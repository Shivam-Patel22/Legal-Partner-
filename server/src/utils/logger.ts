export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogPayload {
  level: LogLevel;
  message: string;
  timestamp: string;
  requestId?: string;
  context?: Record<string, unknown>;
  error?: {
    message: string;
    stack?: string;
    code?: string | number;
  };
}

class Logger {
  private formatLog(
    level: LogLevel,
    message: string,
    meta?: { requestId?: string; context?: Record<string, unknown>; err?: unknown }
  ): string {
    const payload: LogPayload = {
      level,
      message,
      timestamp: new Date().toISOString(),
    };

    if (meta?.requestId) {
      payload.requestId = meta.requestId;
    }

    if (meta?.context) {
      payload.context = meta.context;
    }

    if (meta?.err instanceof Error) {
      payload.error = {
        message: meta.err.message,
        code: (meta.err as { code?: string | number }).code,
        stack: process.env.NODE_ENV === 'production' ? undefined : meta.err.stack,
      };
    }

    return JSON.stringify(payload);
  }

  info(message: string, meta?: { requestId?: string; context?: Record<string, unknown> }): void {
    process.stdout.write(this.formatLog('info', message, meta) + '\n');
  }

  warn(message: string, meta?: { requestId?: string; context?: Record<string, unknown> }): void {
    process.stdout.write(this.formatLog('warn', message, meta) + '\n');
  }

  error(
    message: string,
    meta?: { requestId?: string; context?: Record<string, unknown>; err?: unknown }
  ): void {
    process.stderr.write(this.formatLog('error', message, meta) + '\n');
  }

  debug(message: string, meta?: { requestId?: string; context?: Record<string, unknown> }): void {
    if (process.env.NODE_ENV !== 'production') {
      process.stdout.write(this.formatLog('debug', message, meta) + '\n');
    }
  }
}

export const logger = new Logger();
