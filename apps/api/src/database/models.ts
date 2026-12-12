import {
  Sequelize,
  DataTypes as D,
  type ModelAttributes,
  type ModelStatic,
  Model,
} from 'sequelize';
import { config } from '../config/index';
export const db = new Sequelize(config.DATABASE_URL, {
  logging: false,
  pool: { max: 10, min: 0, idle: 10000 },
  dialectOptions:
    config.DATABASE_SSL === 'verify' || (config.production && config.DATABASE_SSL !== 'disable')
      ? { ssl: { require: true, rejectUnauthorized: true } }
      : {},
});
import { definitionsV1 } from './migrations/schema-v1';
export const definitions = {
  ...definitionsV1,
  resultados: {
    ...definitionsV1.resultados,
    classificacao: {
      type: D.ENUM('sem_indicios', 'leve', 'moderado', 'severo', 'inconclusivo'),
      allowNull: false,
    },
  },
};
export const models = Object.fromEntries(
  Object.entries(definitions).map(([name, attrs]) => [
    name,
    db.define(name, attrs, { tableName: name, timestamps: false }),
  ]),
) as Record<string, ModelStatic<Model<any, any> & { [key: string]: any }>>;
