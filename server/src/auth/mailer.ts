import nodemailer from 'nodemailer';
import { config } from '../config';

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(email: Email): Promise<void>;
}

/** Development fallback: prints emails to the server console instead of sending them. */
export const consoleMailer: Mailer = {
  async send(email) {
    console.log(`\n--- Email to ${email.to} ---\nSubject: ${email.subject}\n\n${email.text}\n----------------------\n`);
  },
};

/** Give up on a mail server that doesn't answer, instead of leaving the request hanging. */
const SEND_TIMEOUT_MS = 15_000;

/**
 * Sends through Resend's HTTPS API. Preferred over SMTP: hosts like Railway (Hobby) block
 * outbound SMTP ports, while HTTPS always gets out.
 */
export function resendMailer(apiKey: string, from: string, fetchImpl: typeof fetch = fetch): Mailer {
  return {
    async send(email) {
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text, html: email.html }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`Resend rejected the email: ${res.status} ${(await res.text()).slice(0, 300)}`);
    },
  };
}

export function smtpMailer(smtpUrl: string, from: string): Mailer {
  const transport = nodemailer.createTransport({
    url: smtpUrl,
    connectionTimeout: SEND_TIMEOUT_MS,
    greetingTimeout: SEND_TIMEOUT_MS,
    socketTimeout: SEND_TIMEOUT_MS,
  });
  return {
    async send(email) {
      await transport.sendMail({ from, ...email });
    },
  };
}

export function createMailer(): Mailer {
  if (config.resendApiKey) return resendMailer(config.resendApiKey, config.emailFrom);
  if (config.smtpUrl) return smtpMailer(config.smtpUrl, config.emailFrom);
  if (config.isProduction) {
    console.warn('Neither RESEND_API_KEY nor SMTP_URL is set: sign-in codes will only be logged, not emailed.');
  }
  return consoleMailer;
}

export function verifyEmailEmail(to: string, code: string, ttlMinutes: number): Email {
  return {
    to,
    subject: `Confirm your RankRecs email: ${code}`,
    text: `Welcome to RankRecs! Enter this code to confirm your email and finish creating your account:\n\n${code}\n\nIt expires in ${ttlMinutes} minutes. If you didn't sign up, you can ignore this email.`,
    html: `<p>Welcome to RankRecs! Enter this code to confirm your email and finish creating your account:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px;font-family:monospace">${code}</p>
<p>It expires in ${ttlMinutes} minutes. If you didn't sign up, you can ignore this email.</p>`,
  };
}

export function signInCodeEmail(to: string, code: string, ttlMinutes: number): Email {
  return {
    to,
    subject: `Your RankRecs sign-in code: ${code}`,
    text: `Your RankRecs sign-in code is ${code}\n\nIt expires in ${ttlMinutes} minutes. If you didn't request it, you can ignore this email.`,
    html: `<p>Your RankRecs sign-in code is</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px;font-family:monospace">${code}</p>
<p>It expires in ${ttlMinutes} minutes. If you didn't request it, you can ignore this email.</p>`,
  };
}
