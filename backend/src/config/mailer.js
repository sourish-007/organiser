import nodemailer from 'nodemailer';

const REQUIRED_MAIL_ENV_VARS = [
  'REVISION_EMAIL_HOST',
  'REVISION_EMAIL_PORT',
  'REVISION_EMAIL_USER',
  'REVISION_EMAIL_PASS',
];

/**
 * Inspect required SMTP environment variables and return any missing keys.
 */
export const getMissingMailEnvVars = () =>
  REQUIRED_MAIL_ENV_VARS.filter((key) => !process.env[key] || !process.env[key].trim());

/**
 * Build and return a configured nodemailer transporter from environment variables,
 * or null with a descriptive console warning if required variables are missing.
 */
export const createMailTransporter = () => {
  const missing = getMissingMailEnvVars();
  if (missing.length > 0) {
    console.warn(
      `[RevisionMailer] Email reminders disabled. Missing required environment variables: ${missing.join(', ')}`
    );
    return null;
  }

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
  });
};

const transporter = createMailTransporter();
export default transporter;
