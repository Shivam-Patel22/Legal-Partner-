import { AppError } from '../middleware/errorHandler.js';

export interface BrevoEmailPayload {
  to: string;
  subject: string;
  htmlContent: string;
  textContent?: string;
}

export interface BrevoSendResult {
  messageId: string;
}

export async function sendBrevoEmail(payload: BrevoEmailPayload): Promise<BrevoSendResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'My Legal Team';

  if (!apiKey || !senderEmail) {
    throw new AppError('Email service is not configured on the server.', 503, 'EMAIL_NOT_CONFIGURED');
  }

  const requestBody = JSON.stringify({
    sender: { name: senderName, email: senderEmail },
    to: [{ email: payload.to }],
    subject: payload.subject,
    htmlContent: payload.htmlContent,
    ...(payload.textContent ? { textContent: payload.textContent } : {}),
  });

  const maxAttempts = 2; // 1 initial attempt + 1 bounded retry for transient failures
  let lastError: AppError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let response: Response;
    try {
      response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': apiKey,
        },
        body: requestBody,
        signal: AbortSignal.timeout(12_000),
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'TimeoutError';
      lastError = new AppError(
        isTimeout ? 'Email provider request timed out.' : 'Unable to reach email provider.',
        504,
        'EMAIL_PROVIDER_UNREACHABLE'
      );
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      throw lastError;
    }

    const rawText = await response.text();
    let parsed: { messageId?: string; message?: string; code?: string } = {};
    try {
      parsed = rawText ? (JSON.parse(rawText) as typeof parsed) : {};
    } catch {
      // Non-JSON response from provider
    }

    if (!response.ok) {
      lastError = new AppError(
        parsed.message || `Email provider rejected request (HTTP ${response.status}).`,
        502,
        'EMAIL_DELIVERY_FAILED',
        { providerStatus: response.status, providerCode: parsed.code }
      );
      // Retry only on transient rate-limit (429) or server errors (5xx), never auth/payload errors
      const isTransient = response.status === 429 || response.status >= 500;
      if (isTransient && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      throw lastError;
    }

    return { messageId: parsed.messageId || 'submitted' };
  }

  throw lastError || new AppError('Email provider request timed out.', 504, 'EMAIL_PROVIDER_UNREACHABLE');
}
