import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type StaffProfile = Tables<"profiles">;

export const staffSessionKey = ["staff-session"] as const;

/** Signed-in user's profile (role, status, commission). RLS only returns the caller's own row to staff. */
export function useStaffSession() {
  return useQuery({
    queryKey: staffSessionKey,
    queryFn: async (): Promise<StaffProfile | null> => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) return null;
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });
}
