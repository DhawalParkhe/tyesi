import { Router } from 'express'
import { AccessToken } from 'livekit-server-sdk'

export const voiceRouter = Router()

/**
 * GET /api/voice/token
 * Generate LiveKit token for the Voice Mode
 */
voiceRouter.get('/token', async (req, res) => {
  try {
    const { roomName, participantName } = req.query
    
    if (!roomName || !participantName) {
      return res.status(400).json({ error: 'Missing roomName or participantName variable' })
    }
    
    if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET || !process.env.LIVEKIT_URL) {
      return res.status(503).json({ error: 'Voice service is not configured' })
    }

    const at = new AccessToken(
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET,
      { identity: participantName, ttl: '10m' },
    )
    at.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true })

    const token = await at.toJwt()
    res.json({ 
      token,
      websocketUrl: process.env.LIVEKIT_URL,
    })
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate voice token' })
  }
})
