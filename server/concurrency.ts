export const MAX_CONCURRENT_PER_IP = 4;
export const MAX_CONCURRENT_TOTAL = 20;

interface Waiter {
  ip: string;
  resolve: () => void;
}

/**
 * Per-client-IP concurrency limiter (max 4 concurrent calls per IP, max 20 total)
 * so one user's burst never stalls other students.
 */
export class IpConcurrencyLimiter {
  private totalActive = 0;
  private readonly activeByIp = new Map<string, number>();
  private readonly waiters: Waiter[] = [];
  private readonly maxPerIp: number;
  private readonly maxTotal: number;

  constructor(
    maxPerIp = MAX_CONCURRENT_PER_IP,
    maxTotal = MAX_CONCURRENT_TOTAL
  ) {
    this.maxPerIp = Math.max(1, maxPerIp);
    this.maxTotal = Math.max(this.maxPerIp, maxTotal);
  }

  private canStart(ip: string): boolean {
    const ipActive = this.activeByIp.get(ip) ?? 0;
    return this.totalActive < this.maxTotal && ipActive < this.maxPerIp;
  }

  private increment(ip: string): void {
    this.totalActive++;
    this.activeByIp.set(ip, (this.activeByIp.get(ip) ?? 0) + 1);
  }

  private decrement(ip: string): void {
    this.totalActive = Math.max(0, this.totalActive - 1);
    const next = (this.activeByIp.get(ip) ?? 1) - 1;
    if (next <= 0) {
      this.activeByIp.delete(ip);
    } else {
      this.activeByIp.set(ip, next);
    }
  }

  private dispatchNext(): void {
    for (let i = 0; i < this.waiters.length; i++) {
      const waiter = this.waiters[i];
      if (this.canStart(waiter.ip)) {
        this.waiters.splice(i, 1);
        this.increment(waiter.ip);
        waiter.resolve();
        i--;
      }
    }
  }

  async run<T>(
    ipOrTask: string | (() => Promise<T>),
    maybeTask?: () => Promise<T>
  ): Promise<T> {
    const ip = typeof ipOrTask === 'string' ? ipOrTask || 'unknown' : 'default';
    const task = typeof ipOrTask === 'function' ? ipOrTask : maybeTask!;

    if (this.canStart(ip)) {
      this.increment(ip);
    } else {
      await new Promise<void>((resolve) => {
        this.waiters.push({ ip, resolve });
      });
    }

    try {
      return await task();
    } finally {
      this.decrement(ip);
      this.dispatchNext();
    }
  }

  getActiveCount(ip?: string): number {
    if (ip !== undefined) {
      return this.activeByIp.get(ip) ?? 0;
    }
    return this.totalActive;
  }

  getQueuedCount(): number {
    return this.waiters.length;
  }
}

export const geminiSemaphore = new IpConcurrencyLimiter(
  MAX_CONCURRENT_PER_IP,
  MAX_CONCURRENT_TOTAL
);
