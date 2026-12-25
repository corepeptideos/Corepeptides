import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Campo do código de rastreio no admin (Pedidos e Embalagem).
 * A equipe digita o código quando o pedido é enviado; o cliente vê
 * o código na página /pedido, com o link para acompanhar a entrega.
 * Código vazio limpa o campo.
 */
export function TrackingCodeField({
  code,
  busy,
  onSave,
}: {
  code: string | null;
  busy: boolean;
  onSave: (code: string) => void;
}) {
  const [value, setValue] = useState(code ?? "");

  // Quando o pedido recarrega (depois de salvar), o campo acompanha.
  useEffect(() => {
    setValue(code ?? "");
  }, [code]);

  const changed = value.trim().toUpperCase() !== (code ?? "");

  return (
    <div className="space-y-1.5">
      <Label htmlFor={`tracking-${code ?? "novo"}`}>Código de rastreio</Label>
      <div className="flex gap-2">
        <Input
          id={`tracking-${code ?? "novo"}`}
          value={value}
          maxLength={40}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          placeholder="Ex.: BR123456789BR"
          className="font-mono uppercase"
        />
        <Button type="button" variant="outline" size="sm" disabled={busy || !changed} onClick={() => onSave(value)}>
          <Truck /> Salvar
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {code
          ? "O cliente vê este código na consulta do pedido, com o link para acompanhar a entrega."
          : "Digite o código quando o pedido for enviado."}
      </p>
    </div>
  );
}
