export const FRIENDLY_BUSY_ERROR =
  'Gemini is very busy right now. Your answers are saved, so tap Try again in a moment.';

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

export function toFriendlyErrorMessage(
  err: unknown,
  fallback = FRIENDLY_BUSY_ERROR
): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}
