import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto';
import { config } from '../config/index';
export function encrypt(value: unknown) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(config.ENCRYPTION_KEY, 'hex'), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return {
    v: 1,
    iv: iv.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
    body: body.toString('base64'),
  };
}
export function decrypt<T = any>(envelope: any): T {
  if (!envelope || envelope.v !== 1) throw new Error('Envelope cifrado inválido');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    Buffer.from(config.ENCRYPTION_KEY, 'hex'),
    Buffer.from(envelope.iv, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(envelope.tag, 'hex'));
  return JSON.parse(
    Buffer.concat([
      decipher.update(Buffer.from(envelope.body, 'base64')),
      decipher.final(),
    ]).toString('utf8'),
  );
}
export const hash = (v: string) => createHash('sha256').update(v).digest('hex');
export const secret = () => randomBytes(32).toString('hex');
export function scrub(text: string, names: string[]) {
  let out = text;
  for (const name of names.filter((n) => n.length > 1).sort((a, b) => b.length - a.length)) {
    out = out.replace(
      new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
      '[identificação removida]',
    );
  }
  return out
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[email removido]')
    .replace(/(?:\+?\d[\d ()-]{7,}\d)/g, '[contacto removido]')
    .replace(/(?:rua|avenida|bairro|travessa)\s+[^\n.;]+/gi, '[morada removida]')
    .replace(/\b\d{5,}[A-Za-z\d]*\b/g, '[identificador removido]')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
