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

  let response: Response;
  try {
    response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: payload.to }],
        subject: payload.subject,
        htmlContent: payload.htmlContent,
        ...(payload.textContent ? { textContent: payload.textContent } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    throw new AppError(
      isTimeout ? 'Email provider request timed out.' : 'Unable to reach email provider.',
      504,
      'EMAIL_PROVIDER_UNREACHABLE'
    );
  }

  const rawText = await response.text();
  let parsed: { messageId?: string; message?: string; code?: string } = {};
  try {
    parsed = rawText ? (JSON.parse(rawText) as typeof parsed) : {};
  } catch {
    // Non-JSON response from provider
  }

  if (!response.ok) {
    throw new AppError(
      parsed.message || `Email provider rejected request (HTTP ${response.status}).`,
      502,
      'EMAIL_DELIVERY_FAILED',
      { providerStatus: response.status, providerCode: parsed.code }
    );
  }

  return { messageId: parsed.messageId || 'submitted' };
}
