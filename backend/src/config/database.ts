import 'dotenv/config'
import { Sequelize } from 'sequelize'

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')

export const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
  pool: { max: 10, min: 0, idle: 10000, acquire: 30000 },
})
