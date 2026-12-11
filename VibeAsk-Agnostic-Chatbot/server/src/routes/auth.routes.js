import { Router } from 'express'
import { Storage } from '../db/storage.js'

export const authRouter = Router()

/**
 * POST /api/auth/sync
 * Syncs the Firebase-authenticated user with the database and returns their persisted profile.
 */
authRouter.post('/sync', async (req, res) => {
  try {
    const { uid, email, displayName, photoURL } = req.body || {}

    if (!uid || typeof uid !== 'string') {
      return res.status(400).json({ error: 'User UID is required' })
    }

    console.log(`🔒 Syncing user to DB: [${uid}] ${email || 'No email'}`)

    const profile = await Storage.syncAuthUser({
      uid,
      email: typeof email === 'string' ? email : '',
      displayName: typeof displayName === 'string' ? displayName : '',
      photoURL: typeof photoURL === 'string' ? photoURL : '',
    })

    res.json({
      success: true,
      message: 'User synchronized with database',
      user: {
        id: profile.userId,
        email: profile.email,
        name: profile.name,
        avatar: profile.avatar,
        tier: profile.tier,
        level: profile.level,
        learningStyle: profile.learningStyle,
        notifications: profile.notifications,
        createdAt: profile.createdAt,
        lastLoginAt: profile.lastLoginAt,
      },
      profile,
    })
  } catch (err) {
    console.error('❌ Auth Sync error:', err)
    res.status(500).json({ error: 'Failed to sync user data', message: err.message })
  }
})
