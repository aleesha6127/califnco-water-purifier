export async function withRetry<T>(
  label: string,
  fn: () => Promise<T>,
  maxAttempts = 3,
  delayMs = 1200
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        const wait = delayMs * attempt;
        console.warn(`[Retry] ${label} attempt ${attempt} failed. Retrying in ${wait}ms...`);
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`${label} failed after ${maxAttempts} attempts`);
}

export function formatInr(amount: number): string {
  const fixed = Math.round(Math.abs(amount)).toString();
  if (fixed.length <= 3) return `₹${fixed}`;
  const lastThree = fixed.slice(-3);
  const rest = fixed.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `₹${rest},${lastThree}`;
}
