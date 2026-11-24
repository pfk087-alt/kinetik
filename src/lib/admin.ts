export function adminParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export interface SalesSlice {
  createdAt: Date;
  totalCents: number;
  taxCents: number;
  shippingCents: number;
  costCents: number;
}

export interface SalesSeriesPoint {
  key: string;
  label: string;
  revenueCents: number;
  profitCents: number;
  orders: number;
}

export function orderProfit(order: Pick<SalesSlice, "totalCents" | "taxCents" | "shippingCents" | "costCents">): number {
  return order.totalCents - order.taxCents - order.shippingCents - order.costCents;
}

export function sumSales(orders: SalesSlice[]) {
  const revenueCents = orders.reduce((sum, order) => sum + order.totalCents, 0);
  const taxCents = orders.reduce((sum, order) => sum + order.taxCents, 0);
  const shippingCents = orders.reduce((sum, order) => sum + order.shippingCents, 0);
  const costCents = orders.reduce((sum, order) => sum + order.costCents, 0);
  const profitCents = revenueCents - taxCents - shippingCents - costCents;
  return {
    revenueCents,
    taxCents,
    shippingCents,
    costCents,
    profitCents,
    orders: orders.length,
    marginPercent: revenueCents > 0 ? (profitCents / revenueCents) * 100 : 0,
    averageOrderCents: orders.length > 0 ? Math.round(revenueCents / orders.length) : 0,
  };
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(date: Date): string {
  const value = new Intl.DateTimeFormat("es-ES", { month: "short" }).format(date).replace(".", "");
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function buildMonthlySeries(orders: SalesSlice[], months = 6): SalesSeriesPoint[] {
  const now = new Date();
  const buckets = new Map<string, SalesSeriesPoint>();
  for (let index = months - 1; index >= 0; index--) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    buckets.set(monthKey(date), {
      key: monthKey(date),
      label: monthLabel(date),
      revenueCents: 0,
      profitCents: 0,
      orders: 0,
    });
  }
  for (const order of orders) {
    const bucket = buckets.get(monthKey(order.createdAt));
    if (!bucket) continue;
    bucket.revenueCents += order.totalCents;
    bucket.profitCents += orderProfit(order);
    bucket.orders += 1;
  }
  return Array.from(buckets.values());
}
