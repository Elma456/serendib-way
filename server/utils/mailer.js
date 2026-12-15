import nodemailer from 'nodemailer';

/** Where the website lives, without a trailing slash. */
export const siteUrl = () =>
  (
    process.env.CLIENT_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:5173')
  ).replace(/\/+$/, '');

const onThisComputer = () => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(siteUrl());

let transport;
const smtp = () => {
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = port === 465;
  transport ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    requireTLS: !secure, // never send the mail password unencrypted
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return transport;
};

// an object, so the tests can stand in for the mail server
export const mailer = {
  async send({ to, subject, text }) {
    if (process.env.SMTP_HOST) {
      await smtp().sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
      return;
    }
    // while developing there is no mail server: show the message in this window instead
    if (onThisComputer() && process.env.NODE_ENV !== 'production') {
      console.log(`\n--- Email (not sent, SMTP_HOST is empty) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`);
      return;
    }
    console.warn('Email is not set up (SMTP_HOST is empty), so no email was sent.');
  },
};
