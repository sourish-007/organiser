import nodemailer from 'nodemailer';

const REQUIRED_SMTP_ENV_VARS = [
  'REVISION_EMAIL_HOST',
  'REVISION_EMAIL_PORT',
  'REVISION_EMAIL_USER',
  'REVISION_EMAIL_PASS',
];

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const RESEND_DEFAULT_SENDER = 'onboarding@resend.dev';

const hasEnv = (key) => Boolean(process.env[key] && process.env[key].trim());

/**
 * When RESEND_API_KEY is set, mail is sent over HTTPS instead of SMTP. Hosts such as
 * Render's free tier block outbound SMTP ports (25/465/587), so SMTP can never work there.
 */
const usesResend = () => hasEnv('RESEND_API_KEY');

/**
 * Inspect required mail environment variables and return any missing keys.
 */
export const getMissingMailEnvVars = () =>
  usesResend() ? [] : REQUIRED_SMTP_ENV_VARS.filter((key) => !hasEnv(key));

/**
 * Address mail is sent from. Defaults to the SMTP user (SMTP) or Resend's shared test sender (HTTPS).
 */
export const getSenderAddress = () => {
  if (hasEnv('REVISION_EMAIL_FROM')) return process.env.REVISION_EMAIL_FROM.trim();
  return usesResend() ? RESEND_DEFAULT_SENDER : (process.env.REVISION_EMAIL_USER || '').trim();
};

/**
 * Address(es) reminders are sent to. Defaults to the SMTP user.
 */
export const getRecipientAddress = () =>
  (process.env.REVISION_EMAIL_TO || process.env.REVISION_EMAIL_USER || '').trim();

const createResendTransporter = () => {
  const apiKey = process.env.RESEND_API_KEY.trim();

  return {
    provider: 'resend',
    // Sending-only keys cannot call any other endpoint, so there is nothing cheap to verify.
    verify: async () => true,
    sendMail: async ({ from, to, subject, text, html }) => {
      const recipients = (Array.isArray(to) ? to : String(to).split(','))
        .map((address) => address.trim())
        .filter(Boolean);

      const response = await fetch(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'User-Agent': 'organiser-backend',
        },
        body: JSON.stringify({ from, to: recipients, subject, text, html }),
        signal: AbortSignal.timeout(20000),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          `Resend API responded ${response.status}: ${body.message || response.statusText}`
        );
      }
      return body;
    },
  };
};

const createSmtpTransporter = () => {
  const host = process.env.REVISION_EMAIL_HOST.trim();
  const port = Number(process.env.REVISION_EMAIL_PORT) || 587;
  const secure = String(process.env.REVISION_EMAIL_SECURE).toLowerCase() === 'true';
  const user = process.env.REVISION_EMAIL_USER.trim();
  const pass = process.env.REVISION_EMAIL_PASS.trim();

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    // Fail fast (instead of nodemailer's 2 minute default) when the port is unreachable/blocked.
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });
};

/**
 * Build and return a mail transporter from environment variables, or null with a
 * descriptive console warning if required variables are missing.
 */
export const createMailTransporter = () => {
  const missing = getMissingMailEnvVars();
  if (missing.length > 0) {
    console.warn(
      `[RevisionMailer] Email reminders disabled. Missing required environment variables: ${missing.join(', ')}`
    );
    return null;
  }

  return usesResend() ? createResendTransporter() : createSmtpTransporter();
};

const transporter = createMailTransporter();
export default transporter;
