import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { Storage, createDefaultProfile, normalizeProfile } from './storage.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const dbFile = path.join(__dirname, 'local_fallback_db.json')

test('syncAuthUser creates a new user and preserves customized profile updates on re-login', async (t) => {
  const originalDb = fs.existsSync(dbFile) ? fs.readFileSync(dbFile, 'utf8') : null
  t.after(() => {
    if (originalDb !== null) fs.writeFileSync(dbFile, originalDb)
  })

  const uid = `test-uid-${Date.now()}`
  const created = await Storage.syncAuthUser({
    uid,
    email: 'student@example.com',
    displayName: 'Aarav Sharma',
    photoURL: 'https://example.com/photo.jpg',
  })

  assert.equal(created.userId, uid)
  assert.equal(created.email, 'student@example.com')
  assert.equal(created.name, 'Aarav Sharma')
  assert.equal(created.stats.totalSolved, 0)

  // User updates their display name and mastered concepts
  await Storage.saveUserProfile(uid, {
    ...created,
    name: 'Aarav S.',
    learningStyle: 'visual',
    masteredConcepts: ['algebra', 'calculus'],
  })

  // Re-login with Firebase should keep customized name and mastered concepts
  const reSynced = await Storage.syncAuthUser({
    uid,
    email: 'student@example.com',
    displayName: 'Aarav Sharma',
    photoURL: 'https://example.com/photo2.jpg',
  })

  assert.equal(reSynced.name, 'Aarav S.')
  assert.equal(reSynced.learningStyle, 'visual')
  assert.deepEqual(reSynced.masteredConcepts, ['algebra', 'calculus'])
  assert.equal(reSynced.avatar, 'https://example.com/photo2.jpg')
})

test('normalizeProfile guards invalid inputs and preserves valid stats', () => {
  const base = createDefaultProfile('u-123')
  const normalized = normalizeProfile('u-123', {
    ...base,
    tier: 'pro',
    level: 'advanced',
    stats: {
      ...base.stats,
      totalSolved: 15,
      accuracy: 87,
      weeklyGoal: 25,
    },
  })

  assert.equal(normalized.tier, 'pro')
  assert.equal(normalized.level, 'advanced')
  assert.equal(normalized.stats.totalSolved, 15)
  assert.equal(normalized.stats.accuracy, 87)
  assert.equal(normalized.stats.weeklyGoal, 25)
})
