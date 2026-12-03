export const DEFAULT_PRICING = {
  paper_sizes: { SHORT: 2, A4: 3, LONG: 4 },
  color_mode_multipliers: { BLACK_AND_WHITE: 0, COLOR: 3 },
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Only absent rates inherit defaults. An explicitly invalid price cannot become a free page. */
export function readRate(matrix: unknown, group: keyof typeof DEFAULT_PRICING, key: string): number {
  const defaults: Readonly<Record<string, number>> = DEFAULT_PRICING[group];
  if (!Object.hasOwn(defaults, key)) return NaN;
  if (matrix == null) return defaults[key];
  if (!isRecord(matrix)) return NaN;
  const rates = matrix[group];
  if (rates === undefined) return defaults[key];
  if (!isRecord(rates)) return NaN;
  if (!Object.hasOwn(rates, key)) return defaults[key];
  const raw = rates[key];
  const rate = typeof raw === 'number' || (typeof raw === 'string' && raw.trim()) ? Number(raw) : NaN;
  return Number.isFinite(rate) && rate >= 0 ? rate : NaN;
}

export const PRICING_FIELDS = [
  { key: 'short', label: 'Short' },
  { key: 'a4', label: 'A4' },
  { key: 'long', label: 'Long' },
  { key: 'color_addon', label: 'Color add-on' },
] as const;

type PriceKey = typeof PRICING_FIELDS[number]['key'];
export type ShopPrices = Record<PriceKey, number>;
export type PriceInputs = Record<PriceKey, string>;

export function pricingInputs(matrix?: unknown): PriceInputs {
  const display = (value: number) => Number.isFinite(value) ? String(value) : '';
  return {
    short: display(readRate(matrix, 'paper_sizes', 'SHORT')),
    a4: display(readRate(matrix, 'paper_sizes', 'A4')),
    long: display(readRate(matrix, 'paper_sizes', 'LONG')),
    color_addon: display(readRate(matrix, 'color_mode_multipliers', 'COLOR')),
  };
}

export function parsePrices(inputs: PriceInputs): ShopPrices | null {
  const prices = {} as ShopPrices;
  for (const { key } of PRICING_FIELDS) {
    const text = inputs[key].trim();
    const value = Number(text);
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text) || !Number.isSafeInteger(Math.round(value * 100))) return null;
    prices[key] = value;
  }
  return prices;
}

export function estimatePrint(matrix: unknown, size: string, mode: string, pageCount: number, copies: number) {
  const basePrice = readRate(matrix, 'paper_sizes', size);
  const colorAdditive = readRate(matrix, 'color_mode_multipliers', mode);
  const total = Math.round((basePrice + colorAdditive) * pageCount * copies * 100) / 100;
  return Number.isFinite(total) ? { basePrice, colorAdditive, pageCount, total } : null;
}
