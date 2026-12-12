import { indiaDate, orderBilled, paid, type Snapshot } from "./model";

export function periodStart(now: number, period: string) {
  if (period === "all") return 0;
  const date = new Date(`${indiaDate(now)}T00:00:00Z`);
  if (period === "week") date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  if (period === "month") date.setUTCDate(1);
  if (period === "year") date.setUTCMonth(0, 1);
  return date.getTime() - 19800000;
}
export function sums<T>(entries: T[], label: (entry: T) => string, value: (entry: T) => number) {
  const summary = new Map<string, number>();
  entries.forEach(entry => { const key = label(entry); if (key) summary.set(key, (summary.get(key) || 0) + value(entry)); });
  return [...summary.entries()].sort((a, b) => b[1] - a[1]);
}
export const transactionValue = (entry: Snapshot["transactions"][number]) => entry.amount * (entry.type === "Refund" ? -1 : 1);
export function report(data: Snapshot, start: number) {
  const within = (time: number) => time >= start && time <= data.now;
  const transactions = data.transactions.filter(entry => within(entry.created));
  const invoices = data.invoices.filter(entry => within(entry.created));
  const netPaid = transactions.reduce((sum, entry) => sum + transactionValue(entry), 0);
  const invoiced = invoices.reduce((sum, entry) => sum + entry.total, 0);
  const balance = data.invoices.reduce((sum, entry) => sum + Math.max(0, entry.total - paid(entry, data.transactions)), 0);
  const byKind = (kind: string) => invoices.reduce((sum, entry) => sum + entry.lines.filter(line => line.kind === kind).reduce((sub, line) => sub + line.amount, 0), 0);
  const expenses = data.admin?.expenses.filter(entry => within(entry.created)) || [];
  return {
    netPaid, invoices, invoiced, balance, transactions, byKind,
    discounts: invoices.reduce((sum, entry) => sum + entry.discount, 0),
    refunds: transactions.filter(entry => entry.type === "Refund").reduce((sum, entry) => sum + entry.amount, 0),
    expenses, cost: expenses.reduce((sum, entry) => sum + entry.amount, 0),
  };
}
export function orderLines(data: Snapshot, start: number) {
  return data.orders.filter(order => orderBilled(order) && order.created >= start && order.created <= data.now).flatMap(order => order.items);
}
