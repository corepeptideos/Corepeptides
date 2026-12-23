import { useMemo, useState } from "react";
import { products } from "@/data/products";
import { SectionHeading } from "@/components/store/section-heading";

/**
 * Calculadora "Quantas UI puxar na seringa de insulina".
 *
 * Cálculo puramente matemático: a dose é a que o usuário digitar, a
 * ferramenta não recomenda dose nenhuma (ver o aviso abaixo do
 * resultado). Nenhuma dose de referência por produto é inventada aqui.
 *
 * Fórmulas:
 * - concentração (mg/mL) = conteúdo do frasco (mg) ÷ diluição (mL)
 * - volume (mL) = dose desejada (mg) ÷ concentração (mg/mL)
 * - UI = volume (mL) × 100 (seringa U-100: 1 mL = 100 UI)
 * - doses por frasco (inteiras) = conteúdo do frasco (mg) ÷ dose (mg)
 * 1 mg = 1000 mcg.
 */

type MassUnit = "mg" | "mcg";

const SYRINGES = [
  { uiPerMl: 100, capacityUi: 100, label: "100 UI (1 mL)" },
  { uiPerMl: 100, capacityUi: 50, label: "50 UI (0,5 mL)" },
  { uiPerMl: 100, capacityUi: 30, label: "30 UI (0,3 mL)" },
] as const;

/** Número em formato pt-BR ("2,5", "1.000", "12,5") para number. */
function parsePtNumber(raw: string): number {
  const text = raw.trim().replace(/\s+/g, "");
  if (!text) return Number.NaN;
  let normalized = text;
  if (normalized.includes(",") && normalized.includes(".")) {
    // "1.000,5": ponto é milhar, vírgula é decimal.
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (normalized.includes(",")) {
    normalized = normalized.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
    // "1.000": ponto é milhar.
    normalized = normalized.replace(/\./g, "");
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value : Number.NaN;
}

function toMg(value: number, unit: MassUnit): number {
  return unit === "mcg" ? value / 1000 : value;
}

/**
 * Extrai o conteúdo do frasco do campo `amount` do catálogo
 * ("30 mg", "12,5 mg", "1.000 mcg", "5 mg + 5 mg" = soma dos dois).
 * Retorna null quando o `amount` não é uma massa por frasco
 * (ex.: "100 UI", "10% · 1,2 mg/mL") — nesse caso o conteúdo
 * digitado pelo usuário é mantido como está.
 */
function parseAmount(amount: string): { value: number; unit: MassUnit } | null {
  const parts = amount.split("+").map((part) => part.trim());
  let totalMg = 0;
  for (const part of parts) {
    const match = part.match(
      /^(\d{1,3}(?:\.\d{3})*(?:,\d+)?|\d+(?:,\d+)?)\s*(mg|mcg)\b/,
    );
    if (!match) return null;
    const amountText = match[1];
    const unit = match[2] as MassUnit | undefined;
    if (!amountText || !unit) return null;
    totalMg += toMg(parsePtNumber(amountText), unit);
  }
  if (!(totalMg > 0)) return null;
  return { value: totalMg, unit: "mg" };
}

function formatPt(value: number, maxDecimals = 2): string {
  // Sem separador de milhar: com agrupamento, 25110 vira "25.110" em
  // pt-BR, o que parece decimal e confunde (foi o que apareceu no
  // print da Gabriela). Sem agrupar, o valor sai sempre como decimal
  // simples ("1,667", "25,11").
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
    useGrouping: false,
  });
}

const inputClass =
  "h-11 min-w-0 w-full rounded-lg border bg-card px-3 text-sm outline-none focus:border-brand";
const labelClass = "mb-1.5 block text-sm font-medium text-primary";

export function DoseCalculator() {
  const [productSlug, setProductSlug] = useState("tirzepatida-30mg");
  const [content, setContent] = useState("30");
  const [contentUnit, setContentUnit] = useState<MassUnit>("mg");
  const [dilution, setDilution] = useState("3");
  const [dose, setDose] = useState("2,5");
  const [doseUnit, setDoseUnit] = useState<MassUnit>("mg");
  const [syringeIndex, setSyringeIndex] = useState(0);

  const product = products.find((item) => item.slug === productSlug);

  function handleProductChange(slug: string) {
    setProductSlug(slug);
    const selected = products.find((item) => item.slug === slug);
    const parsed = selected ? parseAmount(selected.amount) : null;
    if (parsed) {
      setContent(formatPt(parsed.value));
      setContentUnit(parsed.unit);
    }
  }

  const result = useMemo(() => {
    const contentMg = toMg(parsePtNumber(content), contentUnit);
    const dilutionMl = parsePtNumber(dilution);
    const doseMg = toMg(parsePtNumber(dose), doseUnit);
    const syringe = SYRINGES[syringeIndex];
    if (
      !(contentMg > 0) ||
      !(dilutionMl > 0) ||
      !(doseMg > 0) ||
      !syringe
    ) {
      return null;
    }
    const concentration = contentMg / dilutionMl; // mg/mL
    const volumeMl = doseMg / concentration; // mL
    const ui = volumeMl * syringe.uiPerMl;
    const doses = Math.floor(contentMg / doseMg);
    return { concentration, volumeMl, ui, doses, capacityUi: syringe.capacityUi };
  }, [content, contentUnit, dilution, dose, doseUnit, syringeIndex]);

  const show = (value: number | null, format: (n: number) => string) =>
    value === null ? "—" : format(value);

  return (
    <section id="calculo-dose" className="container-store max-w-3xl scroll-mt-36 space-y-6 py-12 sm:py-16">
      <SectionHeading
        eyebrow="Calculadora"
        title="Quantas UI puxar na seringa de insulina"
        description="Digite o conteúdo do frasco, a diluição e a dose que você quer puxar. O cálculo aparece na hora."
      />

      <div className="rounded-2xl border bg-card p-5 sm:p-6">
        {/* Grade em 2 colunas (3 no desktop): a grade anterior tinha 5
            colunas e espremia os campos de conteúdo e dose para ~25 px
            de largura, deixando o texto invisível e o campo impraticável
            para digitar — era o bug do print. Cada campo agora tem
            largura suficiente; os inputs numéricos usam flex-1 min-w-0
            para não encolherem ao lado do select de unidade. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block min-w-0">
            <span className={labelClass}>Produto</span>
            <select
              className={inputClass}
              value={productSlug}
              onChange={(event) => handleProductChange(event.target.value)}
            >
              {products.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name} — {item.amount}
                </option>
              ))}
            </select>
          </label>

          <label className="block min-w-0">
            <span className={labelClass}>Conteúdo do frasco</span>
            <span className="flex min-w-0 gap-2">
              <input
                className={`${inputClass} flex-1`}
                inputMode="decimal"
                type="text"
                autoComplete="off"
                placeholder="Ex.: 30"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                aria-label="Conteúdo do frasco"
              />
              <select
                className="h-11 w-20 shrink-0 rounded-lg border bg-card px-2 text-sm outline-none focus:border-brand"
                value={contentUnit}
                onChange={(event) =>
                  setContentUnit(event.target.value as MassUnit)
                }
                aria-label="Unidade do conteúdo do frasco"
              >
                <option value="mg">mg</option>
                <option value="mcg">mcg</option>
              </select>
            </span>
          </label>

          <label className="block min-w-0">
            <span className={labelClass}>
              Diluição (mL de água bacteriostática)
            </span>
            <input
              className={inputClass}
              inputMode="decimal"
              type="text"
              autoComplete="off"
              placeholder="Ex.: 3"
              value={dilution}
              onChange={(event) => setDilution(event.target.value)}
            />
          </label>

          <label className="block min-w-0">
            <span className={labelClass}>Dose desejada</span>
            <span className="flex min-w-0 gap-2">
              <input
                className={`${inputClass} flex-1`}
                inputMode="decimal"
                type="text"
                autoComplete="off"
                placeholder="Ex.: 2,5"
                value={dose}
                onChange={(event) => setDose(event.target.value)}
                aria-label="Dose desejada"
              />
              <select
                className="h-11 w-20 shrink-0 rounded-lg border bg-card px-2 text-sm outline-none focus:border-brand"
                value={doseUnit}
                onChange={(event) =>
                  setDoseUnit(event.target.value as MassUnit)
                }
                aria-label="Unidade da dose desejada"
              >
                <option value="mg">mg</option>
                <option value="mcg">mcg</option>
              </select>
            </span>
          </label>

          <label className="block min-w-0">
            <span className={labelClass}>Seringa</span>
            <select
              className={inputClass}
              value={syringeIndex}
              onChange={(event) =>
                setSyringeIndex(Number(event.target.value))
              }
            >
              {SYRINGES.map((syringe, index) => (
                <option key={syringe.label} value={index}>
                  {syringe.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border-2 border-brand bg-brand-soft p-4">
            <p className="text-sm text-muted-foreground">Puxar na seringa</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums text-primary">
              {show(result?.ui ?? null, (n) =>
                Number.isInteger(n) ? `${formatPt(n, 0)} UI` : `${formatPt(n, 1)} UI`,
              )}
            </p>
          </div>
          <div className="rounded-xl border bg-background p-4">
            <p className="text-sm text-muted-foreground">Volume (mL)</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-primary">
              {show(result?.volumeMl ?? null, (n) => `${formatPt(n)} mL`)}
            </p>
          </div>
          <div className="rounded-xl border bg-background p-4">
            <p className="text-sm text-muted-foreground">Concentração</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-primary">
              {show(result?.concentration ?? null, (n) => `${formatPt(n, 3)} mg/mL`)}
            </p>
          </div>
          <div className="rounded-xl border bg-background p-4">
            <p className="text-sm text-muted-foreground">Doses por frasco</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-primary">
              {show(result?.doses ?? null, (n) => formatPt(n, 0))}
            </p>
          </div>
        </div>

        {result && result.ui > result.capacityUi && (
          <p className="mt-4 rounded-lg border border-brand bg-brand-soft px-4 py-3 text-sm font-semibold text-primary">
            Atenção: {formatPt(result.ui, 1)} UI não cabem numa seringa de{" "}
            {result.capacityUi} UI. Use uma seringa maior ou divida a dose
            conforme orientação do prescritor.
          </p>
        )}

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Seringa U-100: 1 mL = 100 UI, então 1 UI = 0,01 mL. Conta: UI =
          (dose ÷ concentração) × 100.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Cálculo matemático — a dose é a que você digitar, a ferramenta não
          recomenda dose. Confira sempre com o prescritor.
        </p>
        {product && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Produto selecionado: {product.name} · {product.amount} · diluição{" "}
            {dilution} mL.
          </p>
        )}
      </div>
    </section>
  );
}
