import { safeParseJson } from '../utils/sanitize';

function parseSseEventBlock(
  block: string
): { eventName: string; payload: Record<string, unknown> } | null {
  const lines = block.split('\n');
  let eventName = 'message';
  let dataLine = '';

  for (const line of lines) {
    if (line.startsWith(':')) {
      continue;
    }
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLine += line.slice(5).trim();
    }
  }

  if (!dataLine) {
    return null;
  }

  return {
    eventName,
    payload: safeParseJson<Record<string, unknown>>(dataLine, {}),
  };
}

/**
 * Consumes a UTF-8 SSE ReadableStream, ignoring keepalive comments and
 * dispatching parsed `\n\n`-delimited event blocks to the provided callback.
 */
export async function consumeSseStream(
  res: Response,
  onEvent: (eventName: string, payload: Record<string, unknown>) => void
): Promise<void> {
  if (!res.body) {
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = '';

  const dispatchBlock = (block: string) => {
    const parsed = parseSseEventBlock(block);
    if (parsed) {
      onEvent(parsed.eventName, parsed.payload);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    sseBuffer += decoder.decode(value, { stream: true });

    let splitIdx = sseBuffer.indexOf('\n\n');
    while (splitIdx !== -1) {
      const block = sseBuffer.slice(0, splitIdx).trim();
      sseBuffer = sseBuffer.slice(splitIdx + 2);
      if (block) {
        dispatchBlock(block);
      }
      splitIdx = sseBuffer.indexOf('\n\n');
    }
  }

  if (sseBuffer.trim()) {
    dispatchBlock(sseBuffer.trim());
  }
}
