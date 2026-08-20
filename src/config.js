import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: process.env.PORT || 3000,
  mockMode: process.env.MOCK_MODE !== 'false',

  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: process.env.TELEGRAM_CHAT_ID || '',
  },

  hermesAgentPath: process.env.HERMES_AGENT_PATH || './hermes-agent',

  dbPath: path.resolve(__dirname, '../data/db.json'),
  monitorsPath: path.resolve(__dirname, '../data/monitored_llms.json'),

  db: {
    connectionString: process.env.DATABASE_URL || '',
    host: process.env.PGHOST || 'localhost',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
    database: process.env.PGDATABASE || 'agent-ping',
    port: parseInt(process.env.PGPORT || '5432'),
  }
};
