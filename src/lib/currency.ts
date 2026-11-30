export const CURRENCY_CODE = "XAF";
export const CURRENCY_LABEL = "F CFA";

export function formatCurrency(amount: number): string {
  return `${formatAmount(amount)}\u00a0${CURRENCY_LABEL}`;
}

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(amount);
}
