const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
] as const;

const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function formatPrice(cents: number): string {
  return euro.format(cents / 100);
}

export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const year = match[1];
  const monthIndex = Number(match[2]) - 1;
  const day = match[3];
  const month = MONTHS[monthIndex];
  if (!year || !day || !month) return iso;
  return `${Number(day)} ${month} ${year}`;
}

/** Decimal euro strings from WooCommerce, without floating point drift. */
export function eurosToCents(value: string): number {
  const normalized = value.trim().replace(",", ".");
  const negative = normalized.startsWith("-");
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [wholeRaw, fracRaw = ""] = unsigned.split(".");
  if (!wholeRaw || !/^\d+$/.test(wholeRaw) || (fracRaw !== "" && !/^\d+$/.test(fracRaw))) {
    throw new Error(`Prix invalide: ${value}`);
  }
  const cents = Number(wholeRaw) * 100 + Number((fracRaw + "00").slice(0, 2));
  return negative ? -cents : cents;
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}
