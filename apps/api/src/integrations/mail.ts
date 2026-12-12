import nodemailer from 'nodemailer';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { config, emailEnabled } from '../config/index';
export async function sendMail(to: string, subject: string, text: string) {
  if (!emailEnabled) throw new Error('Envio de email desactivado.');
  if (config.SMTP_URL) {
    await nodemailer
      .createTransport(config.SMTP_URL)
      .sendMail({ from: config.MAIL_FROM, to, subject, text });
    return;
  }
  if (config.production) throw new Error('SMTP não configurado');
  await mkdir('.var/outbox', { recursive: true, mode: 0o700 });
  await writeFile(
    `.var/outbox/${randomUUID()}.json`,
    JSON.stringify({ to, subject, text }, null, 2),
    { mode: 0o600 },
  );
}
