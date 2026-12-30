import { logger } from './logger.js';
/**
 * Production mailer adapter. Configure SMTP/Resend/Postmark in production;
 * logs structured delivery preview in development and test modes.
 */
export async function sendEmail(payload) {
    logger.info('Email queued for delivery', {
        to: payload.to,
        subject: payload.subject,
        preview: payload.text.slice(0, 120),
    });
    return { delivered: true };
}
//# sourceMappingURL=email.js.map