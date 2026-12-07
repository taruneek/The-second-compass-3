export const FRIENDLY_CAPACITY_MESSAGE =
  "We're at capacity right now, please try again later. Your answers and progress are safely saved on your device.";

export const DEFAULT_DAILY_GEMINI_CALL_CAP = 1000;

export class DailyCapacityExceededError extends Error {
  readonly status = 429;
  readonly isCapacityCap = true;

  constructor(message: string = FRIENDLY_CAPACITY_MESSAGE) {
    super(message);
    this.name = 'DailyCapacityExceededError';
  }
}

export function parseDailyCallCap(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') {
    return DEFAULT_DAILY_GEMINI_CALL_CAP;
  }
  const lower = raw.trim().toLowerCase();
  if (lower === 'unlimited' || lower === 'off' || lower === 'none') {
    return Number.POSITIVE_INFINITY;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_DAILY_GEMINI_CALL_CAP;
  }
  return Math.floor(parsed);
}

function getUtcDayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Tracks total live Gemini calls per UTC day to keep costs predictable.
 */
export class DailyGeminiCallLimiter {
  private dayKey: string;
  private count = 0;
  private readonly cap: number;
  private readonly nowFn: () => Date;

  constructor(
    cap: number = parseDailyCallCap(process.env.GEMINI_DAILY_CALL_CAP),
    nowFn: () => Date = () => new Date()
  ) {
    this.cap = cap;
    this.nowFn = nowFn;
    this.dayKey = getUtcDayKey(this.nowFn());
  }

  private rollDayIfNeeded(): void {
    const today = getUtcDayKey(this.nowFn());
    if (today !== this.dayKey) {
      this.dayKey = today;
      this.count = 0;
    }
  }

  consumeOrThrow(): void {
    this.rollDayIfNeeded();
    if (!Number.isFinite(this.cap)) {
      this.count += 1;
      return;
    }
    if (this.count >= this.cap) {
      throw new DailyCapacityExceededError();
    }
    this.count += 1;
  }

  getStats(): { dayKey: string; used: number; cap: number } {
    this.rollDayIfNeeded();
    return {
      dayKey: this.dayKey,
      used: this.count,
      cap: this.cap,
    };
  }
}

export const defaultDailyGeminiLimiter = new DailyGeminiCallLimiter();
