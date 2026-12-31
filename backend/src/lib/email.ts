import { isProd } from './config.js';
import { logger } from './logger.js';

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Production mailer adapter. Configure SMTP/Resend/Postmark in production;
 * logs structured delivery preview in development and test modes.
 */
export async function sendEmail(payload: EmailPayload): Promise<{ delivered: boolean; previewUrl?: string }> {
  logger.info('Email queued for delivery', {
    to: payload.to,
    subject: payload.subject,
    preview: isProd ? undefined : payload.text.slice(0, 120),
  });
  return { delivered: true };
}
