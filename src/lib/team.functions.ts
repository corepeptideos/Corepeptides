import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SITE_ORIGIN = "https://corepeptides.netlify.app";

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido").max(254),
  fullName: z.string().trim().min(2, "Informe o nome").max(120),
  commissionRate: z.number().min(0).max(100),
  role: z.enum(["staff", "admin"]),
});

const regenerateSchema = z.object({ id: z.string().uuid() });

type AuthedContext = { supabase: SupabaseClient<Database>; userId: string };

async function assertActiveAdmin(context: AuthedContext) {
  const { data: me } = await context.supabase
    .from("profiles")
    .select("role, status")
    .eq("id", context.userId)
    .maybeSingle();
  if (!me || me.role !== "admin" || me.status !== "active") {
    throw new Error("Somente o administrador pode fazer isso.");
  }
}

/**
 * Builds our own link from the hashed token instead of using Supabase's `action_link`.
 * The token is only consumed when the employee's browser runs `verifyOtp` on the
 * "definir-senha" page, so link previews (WhatsApp, etc.) can't burn the one-time token.
 */
function buildLink(hashedToken: string, type: "invite" | "recovery") {
  const url = new URL("/admin/definir-senha", SITE_ORIGIN);
  url.searchParams.set("token_hash", hashedToken);
  url.searchParams.set("type", type);
  return url.toString();
}

/**
 * Admin-only: creates the team member and returns a one-time invite link.
 * No e-mail is sent (generateLink), so this does not use the e-mail quota.
 * SECURITY: the link is a credential. It is only returned to the admin's browser —
 * never logged and never stored in the audit log.
 */
export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inviteSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertActiveAdmin(context);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: generated, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "invite",
      email: data.email,
      options: { data: { full_name: data.fullName } },
    });
    const hashedToken = generated?.properties?.hashed_token;
    if (error || !generated?.user || !hashedToken) {
      console.error("[invite] failed", error?.message); // never log the link/token
      const msg = error?.message ?? "";
      if (/already been registered|already exists|email_exists/i.test(msg)) {
        throw new Error(
          "Este e-mail já tem cadastro. Use “Gerar link” na lista da equipe para enviar um novo acesso.",
        );
      }
      throw new Error("Não foi possível gerar o convite. Tente novamente.");
    }

    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({
        full_name: data.fullName,
        status: "active",
        role: data.role,
        commission_rate: data.commissionRate,
      })
      .eq("id", generated.user.id);
    if (profileError) {
      console.error("[invite] profile update failed", profileError.message);
      throw new Error(
        "Usuário criado, mas não foi possível ativar o perfil. Ative-o na lista da equipe e gere o link novamente.",
      );
    }

    await supabaseAdmin.from("admin_audit_logs").insert({
      actor_id: context.userId,
      action: "team.invited",
      entity: "profiles",
      entity_id: generated.user.id,
      details: { email: data.email, role: data.role, commission_rate: data.commissionRate },
    });

    return {
      id: generated.user.id,
      email: data.email,
      fullName: data.fullName,
      link: buildLink(hashedToken, "invite"),
    };
  });

/**
 * Admin-only: new link for someone already on the team.
 * Pending invite → "invite" link. Already set a password → "recovery" link (password reset).
 */
export const regenerateTeamLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => regenerateSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertActiveAdmin(context);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: found, error: findError } = await supabaseAdmin.auth.admin.getUserById(data.id);
    const user = found?.user;
    if (findError || !user?.email) throw new Error("Funcionário não encontrado.");

    const kind: "invite" | "recovery" = user.email_confirmed_at ? "recovery" : "invite";
    const { data: generated, error } = await supabaseAdmin.auth.admin.generateLink(
      kind === "invite"
        ? { type: "invite", email: user.email }
        : { type: "recovery", email: user.email },
    );
    const hashedToken = generated?.properties?.hashed_token;
    if (error || !hashedToken) {
      console.error("[invite] regenerate failed", error?.message);
      throw new Error("Não foi possível gerar o link. Tente novamente.");
    }

    await supabaseAdmin.from("admin_audit_logs").insert({
      actor_id: context.userId,
      action: "team.link_generated",
      entity: "profiles",
      entity_id: user.id,
      details: { email: user.email, kind },
    });

    return {
      id: user.id,
      email: user.email,
      fullName: (user.user_metadata as Record<string, unknown> | undefined)?.["full_name"] as string | undefined ?? user.email,
      kind,
      link: buildLink(hashedToken, kind),
    };
  });

/**
 * Admin-only: permanently removes a team member who has no history.
 * Anyone with sales/payments must be deactivated instead, so reports and commissions stay correct.
 */
export const deleteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => regenerateSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertActiveAdmin(context);
    if (data.id === context.userId) throw new Error("Você não pode excluir a si mesmo.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: target } = await supabaseAdmin
      .from("profiles")
      .select("id, email, full_name, role, status")
      .eq("id", data.id)
      .maybeSingle();
    if (!target) throw new Error("Funcionário não encontrado.");

    if (target.role === "admin" && target.status === "active") {
      const { count } = await supabaseAdmin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin")
        .eq("status", "active")
        .neq("id", data.id);
      if (!count) throw new Error("Não dá para excluir o único administrador ativo.");
    }

    const id = data.id; // validated as a UUID by zod
    const counts = await Promise.all([
      supabaseAdmin.from("sales").select("id", { count: "exact", head: true }).or(`seller_id.eq.${id},created_by.eq.${id},cancelled_by.eq.${id}`),
      supabaseAdmin.from("sale_payments").select("id", { count: "exact", head: true }).eq("recorded_by", id),
      supabaseAdmin.from("commission_payouts").select("id", { count: "exact", head: true }).or(`seller_id.eq.${id},recorded_by.eq.${id}`),
      supabaseAdmin.from("commission_entries").select("id", { count: "exact", head: true }).eq("seller_id", id),
    ]);
    if (counts.some((c) => (c.count ?? 0) > 0)) {
      throw new Error(
        "Este funcionário tem vendas ou pagamentos registrados e não pode ser excluído. Desative o acesso para preservar o histórico.",
      );
    }

    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (error) {
      console.error("[team] delete failed", error.message);
      if (/foreign key|violates/i.test(error.message)) {
        throw new Error("Este funcionário tem registros vinculados. Desative o acesso em vez de excluir.");
      }
      throw new Error("Não foi possível excluir o funcionário. Tente novamente.");
    }
    await supabaseAdmin.from("profiles").delete().eq("id", id); // no-op when the profile was removed by cascade

    await supabaseAdmin.from("admin_audit_logs").insert({
      actor_id: context.userId,
      action: "team.deleted",
      entity: "profiles",
      entity_id: id,
      details: { email: target.email, full_name: target.full_name, role: target.role },
    });

    return { id };
  });
