import pkg from 'pg'
const { Pool } = pkg
import dotenv from 'dotenv'

dotenv.config()

const pool = new Pool({
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || '12413595@sp',
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432', 10),
  database: process.env.PG_DATABASE || 'edugraph',
  connectionTimeoutMillis: 3000,
})

let pgAvailable = false

pool.on('error', (err) => {
  pgAvailable = false
  console.error('PostgreSQL pool error:', err?.message || err?.code || 'Connection lost')
})

export const db = {
  query: (text, params) => pool.query(text, params),
}

export function isPgAvailable() {
  return pgAvailable
}

export async function initDb() {
  if (!process.env.PG_DATABASE && !process.env.DATABASE_URL) {
    pgAvailable = false
    return false
  }

  try {
    const client = await pool.connect()

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id VARCHAR(255) PRIMARY KEY,
        email VARCHAR(255),
        name VARCHAR(255),
        avatar TEXT,
        tier VARCHAR(50) DEFAULT 'free',
        level VARCHAR(50) DEFAULT 'beginner',
        learning_style VARCHAR(50) DEFAULT 'stepwise',
        notifications BOOLEAN DEFAULT true,
        profile_data JSONB DEFAULT '{}'::jsonb,
        last_login_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(255);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS tier VARCHAR(50) DEFAULT 'free';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS level VARCHAR(50) DEFAULT 'beginner';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS learning_style VARCHAR(50) DEFAULT 'stepwise';
      ALTER TABLE users ADD COLUMN IF NOT EXISTS notifications BOOLEAN DEFAULT true;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_data JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ DEFAULT NOW();
      ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

      CREATE TABLE IF NOT EXISTS questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR(255) REFERENCES users(user_id) ON DELETE CASCADE,
        question_text TEXT NOT NULL,
        subject TEXT,
        topic TEXT,
        is_correct BOOLEAN DEFAULT true,
        timestamp TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE questions ADD COLUMN IF NOT EXISTS topic TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS is_correct BOOLEAN DEFAULT true;

      CREATE TABLE IF NOT EXISTS performance (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR(255) REFERENCES users(user_id) ON DELETE CASCADE,
        question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
        is_correct BOOLEAN,
        time_spent_seconds INTEGER,
        score INTEGER,
        recorded_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    client.release()
    pgAvailable = true
    console.log('✅ Native PostgreSQL connected and schema initialized')
    return true
  } catch (err) {
    pgAvailable = false
    const detail = err?.message || err?.errors?.[0]?.message || err?.code || 'Connection refused'
    console.warn(`⚠️ Native PostgreSQL unavailable (${detail}) — using Supabase / local JSON persistence`)
    return false
  }
}
