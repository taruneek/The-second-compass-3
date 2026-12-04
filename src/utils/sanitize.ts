/**
 * Safe text sanitization and JSON parsing helpers used on both client and server.
 */

const HTML_TAG_REGEX = /<[^>]*>/g;

function stripControlChars(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code !== 0x7f)
    ) {
      out += input[i];
    }
  }
  return out;
}

/**
 * Strips HTML tags, angle brackets, and control characters from user input
 * and clamps length to prevent prompt abuse or malformed rendering.
 */
export function sanitizeText(input: unknown, maxLength = 400): string {
  if (typeof input !== 'string') {
    return '';
  }
  return stripControlChars(input)
    .replace(HTML_TAG_REGEX, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitizes an array of user-selected option labels.
 */
export function sanitizeStringArray(
  input: unknown,
  maxItems = 12,
  maxLen = 140
): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  return input
    .map((item) => sanitizeText(item, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

/**
 * Safely parses JSON from Gemini (even if wrapped in markdown fences).
 * Returns `fallback` when parsing fails instead of throwing.
 */
export function safeParseJson<T>(raw: string, fallback: T): T {
  if (typeof raw !== 'string') {
    return fallback;
  }
  let cleaned = raw.trim();
  if (!cleaned) {
    return fallback;
  }

  // Remove optional ```json ... ``` fences
  if (cleaned.startsWith('```')) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

/**
 * Incrementally extracts top-level `{ ... }` objects from a streaming JSON array string.
 * Returns any newly completed objects and the unparsed remainder cursor index.
 */
export function extractCompletedArrayObjects(
  buffer: string,
  startCursor = 0
): { objects: string[]; nextCursor: number } {
  const objects: string[] = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let objStart = -1;
  let nextCursor = startCursor;

  for (let i = startCursor; i < buffer.length; i++) {
    const ch = buffer[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === '{') {
      if (depth === 0) {
        objStart = i;
      }
      depth++;
    } else if (ch === '}') {
      if (depth > 0) {
        depth--;
        if (depth === 0 && objStart !== -1) {
          objects.push(buffer.slice(objStart, i + 1));
          objStart = -1;
          nextCursor = i + 1;
        }
      }
    }
  }

  return { objects, nextCursor };
}
