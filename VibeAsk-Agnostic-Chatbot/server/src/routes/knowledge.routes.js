import { Router } from 'express'
import { knowledgeGraph, generateLearningPath, getGraphData, getNode } from '../knowledge/knowledgeGraph.js'
import { Storage } from '../db/storage.js'

export const knowledgeRouter = Router()

function mergeUserNodes(baseNodes, customNodes = []) {
  const byId = new Map(baseNodes.map((node) => [node.id, node]))
  for (const custom of customNodes) {
    if (!custom || typeof custom.id !== 'string' || typeof custom.label !== 'string') continue
    if (!byId.has(custom.id)) {
      byId.set(custom.id, custom)
    }
  }
  return [...byId.values()]
}

knowledgeRouter.get('/graph', async (req, res) => {
  try {
    const userId = typeof req.query.userId === 'string' ? req.query.userId.trim() : ''
    if (!userId) {
      return res.json(getGraphData())
    }

    const profile = await Storage.getUserProfile(userId)
    const mergedNodes = mergeUserNodes(knowledgeGraph.nodes, profile?.customKnowledgeNodes || [])
    return res.json({
      ...getGraphData(mergedNodes),
      masteredConcepts: profile?.masteredConcepts || [],
      weakTopics: profile?.weakTopics || [],
    })
  } catch (error) {
    console.error('Failed to load knowledge graph:', error)
    return res.json(getGraphData())
  }
})

knowledgeRouter.post('/path', async (req, res) => {
  const { goal, mastered = [], studyTime, userId } = req.body || {}
  const normalizedGoal = typeof goal === 'string' ? goal.trim() : ''
  if (!normalizedGoal) return res.status(400).json({ error: 'A learning goal is required' })
  if (normalizedGoal.length > 120) {
    return res.status(400).json({ error: 'A learning goal must be 120 characters or fewer' })
  }
  if (!Array.isArray(mastered) || mastered.length > 100 || mastered.some((id) => typeof id !== 'string')) {
    return res.status(400).json({ error: 'Mastered concepts must be a list of concept IDs' })
  }

  try {
    const path = await generateLearningPath(normalizedGoal, mastered)

    if (userId && typeof userId === 'string' && path.generated && path.graph?.nodes?.length) {
      const profile = await Storage.getUserProfile(userId)
      if (profile) {
        const existingCustom = Array.isArray(profile.customKnowledgeNodes) ? profile.customKnowledgeNodes : []
        const newGenerated = path.graph.nodes.filter((n) => n.id.startsWith('generated-'))
        const mergedCustom = new Map(existingCustom.map((n) => [n.id, n]))
        newGenerated.forEach((n) => mergedCustom.set(n.id, n))
        profile.customKnowledgeNodes = [...mergedCustom.values()].slice(-80)
        await Storage.saveUserProfile(userId, profile)
      }
    }

    return res.json({
      ...path,
      studyTime: studyTime || null,
      message: path.generated
        ? `AI-generated prerequisite roadmap created for ${path.goal}`
        : `Prerequisite-aware learning path generated for ${path.goal}`,
    })
  } catch (error) {
    console.error('Knowledge roadmap generation failed:', error)
    return res.status(error.status || 500).json({
      error: error.message || 'The learning roadmap could not be generated',
    })
  }
})

knowledgeRouter.get('/concept/:id', (req, res) => {
  const node = getNode(req.params.id)
  if (!node) return res.status(404).json({ error: 'Concept not found' })
  const prerequisites = (node.prerequisites || []).map(getNode).filter(Boolean)
  const dependents = knowledgeGraph.nodes.filter((candidate) =>
    (candidate.prerequisites || []).includes(node.id)
  )
  res.json({ ...node, prerequisites, dependents })
})
