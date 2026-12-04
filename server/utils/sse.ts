import type { Response } from 'express';

export interface SseChannel {
  isClosed: () => boolean;
  sendEvent: (event: string, data: unknown) => void;
  end: () => void;
}

/**
 * Configures an Express Response for SSE streaming with flush, close tracking,
 * and automatic 4-second keepalive comment cleanup.
 */
export function createSseChannel(
  res: Response,
  heartbeatMs = 4000
): SseChannel {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let closed = false;
  const heartbeat = setInterval(() => {
    if (!closed) {
      res.write(': keepalive\n\n');
    }
  }, heartbeatMs);

  const stopHeartbeat = () => {
    clearInterval(heartbeat);
  };

  res.on('close', () => {
    closed = true;
    stopHeartbeat();
  });

  return {
    isClosed: () => closed,
    sendEvent: (event: string, data: unknown) => {
      if (!closed) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    },
    end: () => {
      stopHeartbeat();
      if (!closed) {
        closed = true;
        res.end();
      }
    },
  };
}
