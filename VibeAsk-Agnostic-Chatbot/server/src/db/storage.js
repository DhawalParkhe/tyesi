import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { supabase } from './supabase.js'
import { db, isPgAvailable } from './pg.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_FILE = path.join(__dirname, 'local_fallback_db.json')

let localDb = { users: {}, questions: [], documents: [] }
let supabaseUsersCompatible = true

try {
  if (fs.existsSync(DB_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
    localDb = {
      users: parsed?.users && typeof parsed.users === 'object' ? parsed.users : {},
      questions: Array.isArray(parsed?.questions) ? parsed.questions : [],
      documents: Array.isArray(parsed?.documents) ? parsed.documents : [],
    }
  } else {
    fs.writeFileSync(DB_FILE, JSON.stringify(localDb, null, 2))
  }
} catch (err) {
  console.error('Local DB Init Error:', err)
}

function saveLocalDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(localDb, null, 2))
  } catch (err) {
    console.error('Local DB Save Error:', err)
  }
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

export function createDefaultProfile(userId, seed = {}) {
  const now = new Date().toISOString()
  const isDemo = userId === 'local-demo'

  return {
    userId,
    name: seed.name || (isDemo ? 'Demo Learner' : 'Learner'),
    email: seed.email || (isDemo ? 'demo@edugraph.app' : ''),
    avatar: seed.avatar || '',
    tier: seed.tier || 'free',
    level: seed.level || (isDemo ? 'developing' : 'beginner'),
    learningStyle: seed.learningStyle || 'stepwise',
    notifications: seed.notifications ?? true,
    stats: {
      totalSolved: isDemo ? 12 : 0,
      correctCount: isDemo ? 9 : 0,
      accuracy: isDemo ? 75 : 0,
      streak: 1,
      todaysSolved: isDemo ? 2 : 0,
      lastActiveDate: todayKey(),
      weeklyGoal: 20,
      weeklyProgress: isDemo ? 6 : 0,
      solvedBySubject: isDemo
        ? { physics: 3, chemistry: 2, math: 4, biology: 2, computerScience: 1 }
        : { physics: 0, chemistry: 0, math: 0, biology: 0, computerScience: 0 },
      recentAccuracy: isDemo ? [60, 68, 72, 70, 76, 74, 75] : [0, 0, 0, 0, 0, 0, 0],
    },
    weakTopics: isDemo
      ? [
          { topic: 'Thermodynamics', subject: 'physics', errorRate: 0.5, attempts: 4, errors: 2 },
          { topic: 'Integration', subject: 'math', errorRate: 0.33, attempts: 6, errors: 2 },
        ]
      : [],
    masteredConcepts: isDemo ? ['algebra', 'programming'] : [],
    customKnowledgeNodes: [],
    recentQuestions: isDemo
      ? [
          {
            id: 'demo-1',
            text: 'A Carnot engine operates between 500K and 300K. Find its efficiency.',
            subject: 'physics',
            topic: 'Thermodynamics',
            correct: true,
            type: 'solve',
            timestamp: now,
          },
        ]
      : [],
    lastLoginAt: now,
    updatedAt: now,
    createdAt: now,
  }
}

export function normalizeProfile(userId, raw = {}) {
  const base = createDefaultProfile(userId, raw)
  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {}
  const rawSubjects = rawStats.solvedBySubject && typeof rawStats.solvedBySubject === 'object'
    ? rawStats.solvedBySubject
    : {}

  const recentAccuracy = Array.isArray(rawStats.recentAccuracy) && rawStats.recentAccuracy.length === 7
    ? rawStats.recentAccuracy.map((n) => Math.max(0, Math.min(100, Number(n) || 0)))
    : base.stats.recentAccuracy

  return {
    ...base,
    ...raw,
    userId,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : base.name,
    email: typeof raw.email === 'string' ? raw.email : base.email,
    avatar: typeof raw.avatar === 'string' ? raw.avatar : base.avatar,
    tier: ['free', 'student', 'pro', 'enterprise'].includes(raw.tier) ? raw.tier : base.tier,
    level: ['beginner', 'developing', 'advanced'].includes(raw.level) ? raw.level : base.level,
    learningStyle: ['visual', 'stepwise', 'auditory'].includes(raw.learningStyle) ? raw.learningStyle : base.learningStyle,
    notifications: typeof raw.notifications === 'boolean' ? raw.notifications : base.notifications,
    stats: {
      ...base.stats,
      ...rawStats,
      totalSolved: Number(rawStats.totalSolved) || 0,
      correctCount: Number(rawStats.correctCount) || 0,
      accuracy: Number(rawStats.accuracy) || 0,
      streak: Math.max(1, Number(rawStats.streak) || 1),
      todaysSolved: rawStats.lastActiveDate === todayKey() ? (Number(rawStats.todaysSolved) || 0) : 0,
      lastActiveDate: rawStats.lastActiveDate || base.stats.lastActiveDate,
      weeklyGoal: Math.max(1, Number(rawStats.weeklyGoal) || base.stats.weeklyGoal),
      weeklyProgress: Number(rawStats.weeklyProgress) || 0,
      solvedBySubject: {
        ...base.stats.solvedBySubject,
        ...rawSubjects,
      },
      recentAccuracy,
    },
    weakTopics: Array.isArray(raw.weakTopics) ? raw.weakTopics : base.weakTopics,
    masteredConcepts: Array.isArray(raw.masteredConcepts) ? [...new Set(raw.masteredConcepts.filter((x) => typeof x === 'string'))] : base.masteredConcepts,
    customKnowledgeNodes: Array.isArray(raw.customKnowledgeNodes) ? raw.customKnowledgeNodes : base.customKnowledgeNodes,
    recentQuestions: Array.isArray(raw.recentQuestions) ? raw.recentQuestions.slice(0, 20) : base.recentQuestions,
  }
}

async function readSupabaseProfile(userId) {
  if (!supabase || !supabaseUsersCompatible) return null
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      if (error.code === '22P02' || error.code === '42703' || error.code === '42P01') {
        supabaseUsersCompatible = false
      }
      console.warn('Supabase getUserProfile note:', error.message)
      return null
    }

    if (!data) return null
    if (data.profile_data && typeof data.profile_data === 'object') {
      return normalizeProfile(userId, {
        ...data.profile_data,
        email: data.email || data.profile_data.email,
        name: data.name || data.profile_data.name,
        tier: data.tier || data.profile_data.tier,
        level: data.level || data.profile_data.level,
        learningStyle: data.learning_style || data.profile_data.learningStyle,
      })
    }
    return normalizeProfile(userId, {
      email: data.email,
      name: data.name,
      tier: data.tier,
      level: data.level,
      learningStyle: data.learning_style,
      createdAt: data.created_at,
    })
  } catch (err) {
    console.warn('Supabase getUserProfile skipped:', err?.message || 'Network unavailable')
    return null
  }
}

async function writeSupabaseProfile(userId, profile) {
  if (!supabase || !supabaseUsersCompatible) return false
  try {
    const { error } = await supabase.from('users').upsert({
      id: userId,
      email: profile.email || null,
      name: profile.name,
      tier: profile.tier,
      level: profile.level,
      learning_style: profile.learningStyle,
      profile_data: profile,
    }, { onConflict: 'id' })

    if (error) {
      if (error.code === '22P02' || error.code === '42703' || error.code === '42P01') {
        supabaseUsersCompatible = false
      }
      console.warn('Supabase saveUserProfile note:', error.message)
      return false
    }
    return true
  } catch (err) {
    console.warn('Supabase saveUserProfile skipped:', err?.message || 'Network unavailable')
    return false
  }
}

export const Storage = {
  async getUserProfile(userId) {
    if (!userId) return null

    if (isPgAvailable()) {
      try {
        const res = await db.query(
          'SELECT user_id, email, name, avatar, tier, level, learning_style, notifications, profile_data, last_login_at, updated_at, created_at FROM users WHERE user_id = $1',
          [userId]
        )
        if (res.rows.length > 0) {
          const row = res.rows[0]
          const merged = normalizeProfile(userId, {
            ...(row.profile_data || {}),
            email: row.email || row.profile_data?.email,
            name: row.name || row.profile_data?.name,
            avatar: row.avatar || row.profile_data?.avatar,
            tier: row.tier || row.profile_data?.tier,
            level: row.level || row.profile_data?.level,
            learningStyle: row.learning_style || row.profile_data?.learningStyle,
            notifications: row.notifications ?? row.profile_data?.notifications,
            lastLoginAt: row.last_login_at?.toISOString?.() || row.profile_data?.lastLoginAt,
            updatedAt: row.updated_at?.toISOString?.() || row.profile_data?.updatedAt,
            createdAt: row.created_at?.toISOString?.() || row.profile_data?.createdAt,
          })
          localDb.users[userId] = merged
          saveLocalDb()
          return merged
        }
      } catch (err) {
        console.warn('PG getUserProfile fallback:', err.message)
      }
    }

    const supaProfile = await readSupabaseProfile(userId)
    if (supaProfile) {
      localDb.users[userId] = supaProfile
      saveLocalDb()
      return supaProfile
    }

    if (localDb.users[userId]) {
      return normalizeProfile(userId, localDb.users[userId])
    }

    return null
  },

  async saveUserProfile(userId, profileData) {
    if (!userId) return null
    const normalized = normalizeProfile(userId, {
      ...profileData,
      updatedAt: new Date().toISOString(),
    })

    // Always persist to local JSON database for immediate durability
    localDb.users[userId] = normalized
    saveLocalDb()

    if (isPgAvailable()) {
      try {
        await db.query(
          `INSERT INTO users (user_id, email, name, avatar, tier, level, learning_style, notifications, profile_data, last_login_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             email = COALESCE(EXCLUDED.email, users.email),
             name = COALESCE(EXCLUDED.name, users.name),
             avatar = COALESCE(EXCLUDED.avatar, users.avatar),
             tier = EXCLUDED.tier,
             level = EXCLUDED.level,
             learning_style = EXCLUDED.learning_style,
             notifications = EXCLUDED.notifications,
             profile_data = EXCLUDED.profile_data,
             last_login_at = COALESCE(EXCLUDED.last_login_at, users.last_login_at),
             updated_at = NOW()`,
          [
            userId,
            normalized.email || null,
            normalized.name,
            normalized.avatar || null,
            normalized.tier,
            normalized.level,
            normalized.learningStyle,
            normalized.notifications,
            JSON.stringify(normalized),
            normalized.lastLoginAt || new Date().toISOString(),
          ]
        )
      } catch (err) {
        console.warn('PG saveUserProfile warning:', err.message)
      }
    }

    await writeSupabaseProfile(userId, normalized)
    return normalized
  },

  async syncAuthUser({ uid, email, displayName, photoURL }) {
    if (!uid) throw new Error('User UID is required')
    const existing = await this.getUserProfile(uid)
    const now = new Date().toISOString()

    if (!existing) {
      const fresh = createDefaultProfile(uid, {
        name: displayName || email?.split('@')[0] || 'Learner',
        email: email || '',
        avatar: photoURL || '',
      })
      return await this.saveUserProfile(uid, fresh)
    }

    // Preserve user-customized display name if they already set a custom one in Settings
    const shouldUseFirebaseName = !existing.name || existing.name === 'Learner'
    const updated = {
      ...existing,
      email: email || existing.email,
      name: shouldUseFirebaseName && displayName ? displayName : existing.name,
      avatar: photoURL || existing.avatar,
      lastLoginAt: now,
    }

    // Update daily login streak if user returned on a new calendar day
    const lastDay = existing.stats?.lastActiveDate
    const today = todayKey()
    if (lastDay && lastDay !== today) {
      const diffDays = Math.round((new Date(today) - new Date(lastDay)) / (1000 * 60 * 60 * 24))
      updated.stats = {
        ...existing.stats,
        todaysSolved: 0,
        lastActiveDate: today,
        streak: diffDays === 1 ? (existing.stats.streak || 1) + 1 : 1,
      }
    }

    return await this.saveUserProfile(uid, updated)
  },

  async addDocument(document) {
    localDb.documents.push(document)
    saveLocalDb()

    if (supabase) {
      try {
        const { error } = await supabase.from('documents').insert({
          id: document.id,
          name: document.name,
          chunks: document.chunks,
        })
        if (error) console.warn('Supabase addDocument note:', error.message)
      } catch (err) {
        console.warn('Supabase addDocument skipped:', err?.message)
      }
    }
  },

  async getAllDocuments() {
    if (supabase) {
      try {
        const { data, error } = await supabase.from('documents').select('*')
        if (!error && Array.isArray(data) && data.length > 0) return data
      } catch {
        // fallback below
      }
    }
    return localDb.documents
  },

  async getAllUsers() {
    if (isPgAvailable()) {
      try {
        const res = await db.query('SELECT user_id, profile_data FROM users')
        if (res.rows.length > 0) {
          return res.rows.map((row) => normalizeProfile(row.user_id, row.profile_data || {}))
        }
      } catch (err) {
        console.warn('PG getAllUsers fallback:', err.message)
      }
    }

    if (supabase && supabaseUsersCompatible) {
      try {
        const { data, error } = await supabase.from('users').select('*')
        if (!error && Array.isArray(data)) {
          return data.map((row) => normalizeProfile(row.id, row.profile_data || row))
        }
      } catch {
        // fallback below
      }
    }

    return Object.entries(localDb.users).map(([id, profile]) => normalizeProfile(id, profile))
  },

  async ensureUserExists(userId) {
    if (!userId) return null
    const existing = await this.getUserProfile(userId)
    if (existing) return existing
    return await this.saveUserProfile(userId, createDefaultProfile(userId))
  },

  async saveQuestion(userId, questionText, subject, extra = {}) {
    const record = {
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      questionText,
      subject,
      topic: extra.topic || '',
      isCorrect: extra.isCorrect ?? true,
      timestamp: new Date().toISOString(),
    }

    localDb.questions.unshift(record)
    if (localDb.questions.length > 200) localDb.questions = localDb.questions.slice(0, 200)
    saveLocalDb()

    if (!isPgAvailable()) return record.id

    try {
      await this.ensureUserExists(userId)
      const res = await db.query(
        'INSERT INTO questions (user_id, question_text, subject, topic, is_correct) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [userId, questionText, subject, extra.topic || null, extra.isCorrect ?? true]
      )
      return res.rows[0].id
    } catch (err) {
      console.warn('saveQuestion PG warning:', err.message)
      return record.id
    }
  },

  async savePerformance(userId, questionId, isCorrect, timeSpentSecs, score) {
    if (!isPgAvailable() || !questionId) return
    // Only insert into PG performance if questionId looks like a UUID
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(questionId))) return
    try {
      await db.query(
        'INSERT INTO performance (user_id, question_id, is_correct, time_spent_seconds, score) VALUES ($1, $2, $3, $4, $5)',
        [userId, questionId, isCorrect, timeSpentSecs, score]
      )
    } catch (err) {
      console.warn('savePerformance PG warning:', err.message)
    }
  },
}
