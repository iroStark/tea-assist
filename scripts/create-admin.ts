import { db, models } from '../apps/api/src/database/models';
import { encrypt } from '../apps/api/src/security/crypto';
import { emailSchema, passwordSchema, text } from '../packages/contracts/src';
import bcrypt from 'bcryptjs';
const email = emailSchema.parse(process.env.ADMIN_EMAIL),
  password = passwordSchema.parse(process.env.ADMIN_PASSWORD),
  name = text(150).min(2).parse(process.env.ADMIN_NAME);
if (await models.utilizadores.findOne({ where: { email } }))
  throw new Error('A conta já existe; não foi alterada.');
await models.utilizadores.create({
  email,
  nome: encrypt(name),
  senha_hash: await bcrypt.hash(password, 12),
  perfil: 'administrador',
  estado: 'activo',
  email_verificado: true,
});
console.log(
  'Conta administrativa criada. Remova as variáveis ADMIN_PASSWORD do ambiente após o uso.',
);
await db.close();
