import { Router } from 'express'
import { Storage, createDefaultProfile, normalizeProfile } from '../db/storage.js'

export const personalizationRouter = Router()

const curatedPracticePool = [
  { id: 'p1', text: 'A Carnot engine operates between 500K and 300K. Find its efficiency.', subject: 'physics', chapter: 'Thermodynamics', difficulty: 'medium' },
  { id: 'p2', text: 'Identify the major product: CH₃CH=CH₂ + HBr →', subject: 'chemistry', chapter: 'Organic Reactions', difficulty: 'easy' },
  { id: 'p3', text: 'Evaluate: ∫(x²+1)/(x⁴+1) dx', subject: 'math', chapter: 'Integration', difficulty: 'hard' },
  { id: 'p4', text: 'In a dihybrid cross AaBb × AaBb, what fraction of offspring will be homozygous for both traits?', subject: 'biology', chapter: 'Genetics', difficulty: 'medium' },
  { id: 'p5', text: 'Two charges of +2μC and -3μC are placed 10 cm apart. Find the electric field at midpoint.', subject: 'physics', chapter: 'Electrostatics', difficulty: 'hard' },
  { id: 'p6', text: 'Explain time complexity differences between merge sort and quicksort in the worst case.', subject: 'computerScience', chapter: 'Algorithms', difficulty: 'medium' },
]

function buildSuggestedQuestions(profile) {
  const weak = (profile.weakTopics || []).slice(0, 3)
  const weakDriven = weak.map((wt, index) => {
    const match = curatedPracticePool.find(
      (q) => q.subject === wt.subject || q.chapter.toLowerCase().includes((wt.topic || '').toLowerCase())
    )
    if (match) return { ...match, reason: `${Math.round((wt.errorRate || 0.5) * 100)}% error rate` }
    return {
      id: `weak-${index + 1}`,
      text: `Practice problem on ${wt.topic}: explain the core rule and solve a worked example.`,
      subject: wt.subject || 'math',
      chapter: wt.topic || 'Core Concepts',
      difficulty: wt.errorRate > 0.5 ? 'medium' : 'hard',
      reason: `${Math.round((wt.errorRate || 0.5) * 100)}% error rate`,
    }
  })

  const seen = new Set(weakDriven.map((q) => q.text))
  const filled = [...weakDriven]
  for (const item of curatedPracticePool) {
    if (filled.length >= 4) break
    if (!seen.has(item.text)) {
      filled.push(item)
      seen.add(item.text)
    }
  }
  return filled
}

function getMondayDayIndex() {
  // JS getDay(): 0=Sun..6=Sat -> map to 0=Mon..6=Sun
  const day = new Date().getDay()
  return day === 0 ? 6 : day - 1
}

/**
 * GET /api/personalization/profile/:userId
 * Get user personalization profile from DB
 */
personalizationRouter.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params
    let profile = await Storage.getUserProfile(userId)
    if (!profile) {
      profile = createDefaultProfile(userId)
      profile = await Storage.saveUserProfile(userId, profile)
    }
    res.json({
      ...profile,
      suggestedQuestions: buildSuggestedQuestions(profile),
    })
  } catch (err) {
    console.error('Failed to fetch profile:', err)
    res.status(500).json({ error: 'Failed to fetch profile' })
  }
})

/**
 * PUT /api/personalization/profile/:userId
 * Update user profile & preferences in DB
 */
personalizationRouter.put('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params
    const { name, learningStyle, notifications, weeklyGoal, level, tier } = req.body || {}

    let profile = await Storage.getUserProfile(userId)
    if (!profile) {
      profile = createDefaultProfile(userId)
    }

    const updated = normalizeProfile(userId, {
      ...profile,
      ...(typeof name === 'string' && name.trim() ? { name: name.trim().slice(0, 80) } : {}),
      ...(typeof learningStyle === 'string' && ['visual', 'stepwise', 'auditory'].includes(learningStyle)
        ? { learningStyle }
        : {}),
      ...(typeof notifications === 'boolean' ? { notifications } : {}),
      ...(typeof level === 'string' && ['beginner', 'developing', 'advanced'].includes(level)
        ? { level }
        : {}),
      ...(typeof tier === 'string' && ['free', 'student', 'pro', 'enterprise'].includes(tier)
        ? { tier }
        : {}),
      stats: {
        ...profile.stats,
        ...(Number.isFinite(Number(weeklyGoal)) && Number(weeklyGoal) >= 1 && Number(weeklyGoal) <= 200
          ? { weeklyGoal: Math.round(Number(weeklyGoal)) }
          : {}),
      },
    })

    const saved = await Storage.saveUserProfile(userId, updated)
    res.json({
      success: true,
      profile: {
        ...saved,
        suggestedQuestions: buildSuggestedQuestions(saved),
      },
    })
  } catch (err) {
    console.error('Failed to update profile:', err)
    res.status(500).json({ error: 'Failed to update profile' })
  }
})

/**
 * PUT /api/personalization/knowledge/:userId
 * Persist user's mastered concepts and custom knowledge graph nodes
 */
personalizationRouter.put('/knowledge/:userId', async (req, res) => {
  try {
    const { userId } = req.params
    const { masteredConcepts, customKnowledgeNodes } = req.body || {}

    let profile = await Storage.getUserProfile(userId)
    if (!profile) {
      profile = createDefaultProfile(userId)
    }

    if (Array.isArray(masteredConcepts)) {
      profile.masteredConcepts = [...new Set(masteredConcepts.filter((id) => typeof id === 'string').slice(0, 200))]
    }
    if (Array.isArray(customKnowledgeNodes)) {
      profile.customKnowledgeNodes = customKnowledgeNodes
        .filter((node) => node && typeof node.id === 'string' && typeof node.label === 'string')
        .slice(-80)
    }

    const saved = await Storage.saveUserProfile(userId, profile)
    res.json({
      success: true,
      masteredConcepts: saved.masteredConcepts,
      customKnowledgeNodes: saved.customKnowledgeNodes,
    })
  } catch (err) {
    console.error('Failed to save knowledge progress:', err)
    res.status(500).json({ error: 'Failed to save knowledge progress' })
  }
})

/**
 * POST /api/personalization/track
 * Track a question solve, doubt, or exam attempt in DB
 */
personalizationRouter.post('/track', async (req, res) => {
  try {
    const {
      userId,
      subject = 'math',
      topic = 'General',
      correct = true,
      questionText = '',
      type = 'solve',
      score,
      totalQuestions,
    } = req.body || {}

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' })
    }

    let profile = await Storage.getUserProfile(userId)
    if (!profile) {
      profile = createDefaultProfile(userId)
    }

    const today = new Date().toISOString().slice(0, 10)
    const normalizedSubject = ['physics', 'chemistry', 'math', 'biology', 'computerScience'].includes(subject)
      ? subject
      : 'math'

    // Support both single-question solves and multi-question exam submissions
    const questionCount = Number.isFinite(Number(totalQuestions)) && Number(totalQuestions) > 0
      ? Math.round(Number(totalQuestions))
      : 1
    const correctIncrement = Number.isFinite(Number(score)) && Number(totalQuestions) > 0
      ? Math.max(0, Math.min(questionCount, Math.round(Number(score))))
      : (correct ? 1 : 0)

    profile.stats.totalSolved += questionCount
    profile.stats.correctCount = (profile.stats.correctCount || 0) + correctIncrement
    profile.stats.solvedBySubject[normalizedSubject] =
      (profile.stats.solvedBySubject[normalizedSubject] || 0) + questionCount

    if (profile.stats.lastActiveDate !== today) {
      const diffDays = profile.stats.lastActiveDate
        ? Math.round((new Date(today) - new Date(profile.stats.lastActiveDate)) / (1000 * 60 * 60 * 24))
        : 0
      profile.stats.streak = diffDays === 1 ? (profile.stats.streak || 1) + 1 : 1
      profile.stats.todaysSolved = questionCount
      profile.stats.lastActiveDate = today
    } else {
      profile.stats.todaysSolved = (profile.stats.todaysSolved || 0) + questionCount
    }

    profile.stats.weeklyProgress = (profile.stats.weeklyProgress || 0) + questionCount
    profile.stats.accuracy = profile.stats.totalSolved > 0
      ? Math.round((profile.stats.correctCount / profile.stats.totalSolved) * 100)
      : 0

    // Update today's bucket in 7-day recentAccuracy
    const dayIdx = getMondayDayIndex()
    const recent = Array.isArray(profile.stats.recentAccuracy) && profile.stats.recentAccuracy.length === 7
      ? [...profile.stats.recentAccuracy]
      : [0, 0, 0, 0, 0, 0, 0]
    recent[dayIdx] = profile.stats.accuracy
    profile.stats.recentAccuracy = recent

    // Update weak topics when topic is provided
    const cleanTopic = String(topic || '').trim()
    if (cleanTopic) {
      const existingTopic = profile.weakTopics.find(
        (t) => t.topic.toLowerCase() === cleanTopic.toLowerCase() && t.subject === normalizedSubject
      )
      const errorsToAdd = questionCount - correctIncrement
      if (existingTopic) {
        existingTopic.attempts = (existingTopic.attempts || 0) + questionCount
        existingTopic.errors = (existingTopic.errors || 0) + errorsToAdd
        existingTopic.errorRate = Math.min(1, existingTopic.errors / existingTopic.attempts)
        existingTopic.lastAttempt = new Date().toISOString()
      } else if (errorsToAdd > 0 || type === 'doubt') {
        profile.weakTopics.push({
          topic: cleanTopic,
          subject: normalizedSubject,
          attempts: questionCount,
          errors: Math.max(1, errorsToAdd),
          errorRate: Math.max(1, errorsToAdd) / questionCount,
          lastAttempt: new Date().toISOString(),
        })
      }
      profile.weakTopics.sort((a, b) => b.errorRate - a.errorRate)
      profile.weakTopics = profile.weakTopics.slice(0, 12)
    }

    // Record recent activity item
    if (questionText) {
      profile.recentQuestions = [
        {
          id: `act_${Date.now()}`,
          text: String(questionText).slice(0, 160),
          subject: normalizedSubject,
          topic: cleanTopic || normalizedSubject,
          correct: correctIncrement >= Math.ceil(questionCount / 2),
          score: Number.isFinite(Number(score)) && Number(totalQuestions) > 0 ? `${score}/${totalQuestions}` : undefined,
          type,
          timestamp: new Date().toISOString(),
        },
        ...(profile.recentQuestions || []),
      ].slice(0, 15)
    }

    // Recalculate learner level
    if (profile.stats.totalSolved >= 5) {
      if (profile.stats.accuracy >= 80) profile.level = 'advanced'
      else if (profile.stats.accuracy >= 50) profile.level = 'developing'
      else profile.level = 'beginner'
    }

    const saved = await Storage.saveUserProfile(userId, profile)

    res.json({
      profile: {
        ...saved,
        suggestedQuestions: buildSuggestedQuestions(saved),
      },
      message: 'Progress tracked',
    })
  } catch (err) {
    console.error('Failed to track progress:', err)
    res.status(500).json({ error: 'Failed to track progress' })
  }
})

/**
 * GET /api/personalization/suggestions/:userId
 * Get personalized question suggestions based on weak areas
 */
personalizationRouter.get('/suggestions/:userId', async (req, res) => {
  try {
    let profile = await Storage.getUserProfile(req.params.userId)
    if (!profile) {
      profile = createDefaultProfile(req.params.userId)
      profile = await Storage.saveUserProfile(req.params.userId, profile)
    }

    const suggestions = buildSuggestedQuestions(profile)
    res.json({ suggestions, level: profile.level })
  } catch (err) {
    res.status(500).json({ error: 'Failed to get suggestions' })
  }
})
