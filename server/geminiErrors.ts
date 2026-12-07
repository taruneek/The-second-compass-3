export const FRIENDLY_BUSY_MESSAGE =
  'Gemini is very busy right now. Your answers are saved, so tap Try again in a moment.';

export function redactPotentialSecrets(text: string): string {
  return text.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]');
}

export function extractRawErrorDetails(err: unknown): {
  status: number;
  rawMessage: string;
} {
  let status = 500;
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const parsed = Number((err as { status?: unknown }).status);
    if (Number.isFinite(parsed) && parsed > 0) {
      status = parsed;
    }
  }

  const rawMessage = redactPotentialSecrets(
    err instanceof Error ? err.message : String(err)
  ).slice(0, 1500);
  const lower = rawMessage.toLowerCase();

  if (status === 500) {
    if (lower.includes('timed out') || lower.includes('timeout')) {
      status = 408;
    } else if (lower.includes('429') || lower.includes('resource_exhausted')) {
      status = 429;
    } else if (lower.includes('503') || lower.includes('unavailable')) {
      status = 503;
    } else if (lower.includes('404') || lower.includes('not_found')) {
      status = 404;
    } else if (
      lower.includes('403') ||
      lower.includes('permission_denied') ||
      lower.includes('api_key_invalid')
    ) {
      status = 403;
    } else if (lower.includes('400') || lower.includes('invalid_argument')) {
      status = 400;
    }
  }

  return { status, rawMessage };
}

export function isCapacityCapError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'isCapacityCap' in err &&
    Boolean((err as { isCapacityCap?: unknown }).isCapacityCap)
  );
}

export function isDailyQuotaExhaustedError(err: unknown): boolean {
  if (isCapacityCapError(err)) {
    return false;
  }
  const { status, rawMessage } = extractRawErrorDetails(err);
  if (
    status !== 429 &&
    !rawMessage.toLowerCase().includes('resource_exhausted')
  ) {
    return false;
  }
  const lower = rawMessage.toLowerCase();
  return (
    lower.includes('requests per day') ||
    lower.includes('free_tier_requests') ||
    lower.includes('per_day') ||
    /retry in \d+h/i.test(rawMessage)
  );
}

export function isRetryableOverloadError(err: unknown): boolean {
  if (isCapacityCapError(err) || isDailyQuotaExhaustedError(err)) {
    return false;
  }

  const { status, rawMessage } = extractRawErrorDetails(err);
  const message = rawMessage.toLowerCase();

  return (
    status === 408 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    message.includes('429') ||
    message.includes('resource_exhausted') ||
    message.includes('rate limit') ||
    message.includes('503') ||
    message.includes('unavailable') ||
    message.includes('high demand') ||
    message.includes('overloaded') ||
    message.includes('temporarily') ||
    message.includes('timed out') ||
    message.includes('timeout') ||
    message.includes('econnreset') ||
    message.includes('etimedout') ||
    message.includes('fetch failed')
  );
}

export function extractSafeError(err: unknown): {
  status: number;
  message: string;
  rawError: string;
} {
  const { status, rawMessage } = extractRawErrorDetails(err);

  if (isCapacityCapError(err)) {
    return {
      status: 429,
      message:
        rawMessage ||
        "We're at capacity right now, please try again later. Your answers and progress are safely saved on your device.",
      rawError: rawMessage,
    };
  }

  if (isDailyQuotaExhaustedError(err)) {
    return {
      status: 429,
      message:
        'Gemini reached today’s free limit (20 requests/day). Your answers are saved—use the Starter plan or Try demo student, or connect a billing-enabled key in Settings > Secrets.',
      rawError: rawMessage,
    };
  }

  if (isRetryableOverloadError(err)) {
    return {
      status: status === 429 ? 429 : status === 408 ? 408 : 503,
      message: FRIENDLY_BUSY_MESSAGE,
      rawError: rawMessage,
    };
  }

  const lower = rawMessage.toLowerCase();
  if (
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid')
  ) {
    return {
      status: 403,
      message:
        'Gemini API key needs attention in Settings > Secrets. Your answers are saved.',
      rawError: rawMessage,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: FRIENDLY_BUSY_MESSAGE,
    rawError: rawMessage,
  };
}
