export function formatCurrency(amount: number): string {
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const fixed = Math.round(absAmount).toString();
  let formatted = fixed;
  if (fixed.length > 3) {
    const lastThree = fixed.slice(-3);
    const rest = fixed.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    formatted = `${rest},${lastThree}`;
  }
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getDefaultDealerPrice(customerPrice: number): number {
  const discounted = Math.round(customerPrice * 0.85);
  return discounted > 500 ? Math.floor(discounted / 100) * 100 + 99 : discounted;
}

export function isTodayIso(iso?: string): boolean {
  if (!iso) return false;
  const target = new Date(iso);
  const now = new Date();
  return (
    target.getFullYear() === now.getFullYear() &&
    target.getMonth() === now.getMonth() &&
    target.getDate() === now.getDate()
  );
}
