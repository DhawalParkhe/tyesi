import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { buildLearningPath, generateLearningPath } from './knowledgeGraph.js'
import { callAI } from '../agents/mistralClient.js'

const providerKeys = ['MISTRAL_API_KEY', 'GROQ_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY']
const originalEnvironment = Object.fromEntries(providerKeys.map((key) => [key, process.env[key]]))

after(() => {
  for (const key of providerKeys) {
    if (originalEnvironment[key] === undefined) delete process.env[key]
    else process.env[key] = originalEnvironment[key]
  }
})

function setProviders(t, values = {}) {
  for (const key of providerKeys) {
    delete process.env[key]
    if (values[key]) process.env[key] = values[key]
  }
  t.after(() => {
    for (const key of providerKeys) {
      if (originalEnvironment[key] === undefined) delete process.env[key]
      else process.env[key] = originalEnvironment[key]
    }
  })
}

function mockFetch(t, handler) {
  const originalFetch = globalThis.fetch
  globalThis.fetch = handler
  t.after(() => { globalThis.fetch = originalFetch })
}

const linearRegressionRoadmap = {
  nodes: [
    {
      id: 'algebra',
      label: 'Algebra',
      domain: 'Mathematics',
      level: 'foundational',
      description: 'Work with variables and equations.',
      prerequisites: [],
    },
    {
      id: 'descriptive-statistics',
      label: 'Descriptive Statistics',
      domain: 'Statistics',
      level: 'foundational',
      description: 'Summarize data with measures and distributions.',
      prerequisites: ['algebra'],
    },
    {
      id: 'correlation',
      label: 'Correlation',
      domain: 'Statistics',
      level: 'intermediate',
      description: 'Measure the direction and strength of an association.',
      prerequisites: ['descriptive-statistics'],
    },
    {
      id: 'least-squares',
      label: 'Least Squares',
      domain: 'Statistics',
      level: 'intermediate',
      description: 'Choose model parameters by minimizing squared errors.',
      prerequisites: ['correlation'],
    },
    {
      id: 'linear-regression',
      label: 'Linear Regression',
      domain: 'Statistics',
      level: 'advanced',
      description: 'Model a numeric outcome using a linear relationship.',
      prerequisites: ['least-squares'],
    },
  ],
}

test('known concepts continue using the curated roadmap without a provider', () => {
  for (const key of providerKeys) delete process.env[key]
  const path = buildLearningPath('machine learning', ['algebra'])

  assert.equal(path.found, true)
  assert.equal(path.nodes.at(-1).id, 'machine-learning')
  assert.equal(path.nodes.some((node) => node.id === 'algebra'), false)
})

test('unknown concepts generate a validated roadmap and reuse curated prerequisites', async (t) => {
  setProviders(t, { MISTRAL_API_KEY: 'test-only' })
  let request
  mockFetch(t, async (_url, options) => {
    request = JSON.parse(options.body)
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify(linearRegressionRoadmap) } }] }),
    }
  })

  const path = await generateLearningPath('Linear Regression', ['algebra'])
  const generatedEdges = path.graph.edges

  assert.equal(request.response_format.type, 'json_object')
  assert.equal(path.generated, true)
  assert.equal(path.goal, 'Linear Regression')
  assert.equal(path.nodes.some((node) => node.id === 'algebra'), false)
  assert.equal(path.nodes.at(-1).id, 'generated-linear-regression')
  assert.equal(path.roadmapNodeIds.includes('algebra'), true)
  assert.equal(generatedEdges.some((edge) => edge.source === 'algebra' && edge.target === 'generated-descriptive-statistics'), true)
  assert.equal(path.nodes.find((node) => node.id === 'generated-correlation').description, 'Measure the direction and strength of an association.')
})

test('dynamic roadmap generation reports missing provider configuration', async (t) => {
  setProviders(t)
  await assert.rejects(
    generateLearningPath('A topic not in the catalog'),
    (error) => error.status === 503 && error.message.includes('MISTRAL_API_KEY'),
  )
})

test('dynamic roadmap generation rejects prerequisite cycles', async (t) => {
  setProviders(t, { MISTRAL_API_KEY: 'test-only' })
  const cyclicRoadmap = {
    nodes: [
      { id: 'first', label: 'First Idea', domain: 'General', level: 'foundational', description: 'First.', prerequisites: ['second'] },
      { id: 'second', label: 'Second Idea', domain: 'General', level: 'intermediate', description: 'Second.', prerequisites: ['first'] },
      { id: 'cycle-topic', label: 'Cycle Topic', domain: 'General', level: 'advanced', description: 'Target.', prerequisites: ['first'] },
    ],
  }
  mockFetch(t, async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify(cyclicRoadmap) } }] }),
  }))

  await assert.rejects(
    generateLearningPath('Cycle Topic'),
    (error) => error.status === 502 && error.message.includes('circular prerequisite'),
  )
})

test('Gemini receives JSON response configuration through the shared AI client', async (t) => {
  setProviders(t, { GOOGLE_GENERATIVE_AI_API_KEY: 'test-only' })
  let generationConfig
  mockFetch(t, async (_url, options) => {
    generationConfig = JSON.parse(options.body).generationConfig
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }),
    }
  })

  const response = await callAI([{ role: 'user', content: 'Return JSON.' }], { jsonMode: true, maxTokens: 32 })

  assert.equal(response, '{"ok":true}')
  assert.equal(generationConfig.responseMimeType, 'application/json')
  assert.equal(generationConfig.maxOutputTokens, 32)
})
