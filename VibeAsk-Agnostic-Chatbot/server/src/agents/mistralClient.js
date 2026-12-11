/**
 * AI Client
 * Supports Mistral (primary), Groq (fallback), and Google Gemini
 * Falls back to mock responses when no API key works
 */

const MISTRAL_API_URL = 'https://api.mistral.ai/v1/chat/completions'
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const GEMINI_MODEL = 'gemini-3.6-flash'
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

/**
 * Call Mistral API (primary LLM)
 */
async function callMistralAPI(messages, options = {}) {
  const apiKey = process.env.MISTRAL_API_KEY
  if (!apiKey) return null

  try {
    const response = await fetch(MISTRAL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: options.model || 'mistral-small-latest',
        messages,
        temperature: options.temperature ?? 0.3,
        max_tokens: options.maxTokens ?? 4096,
        ...(options.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    })

    if (!response.ok) {
      console.error('Mistral API error:', response.status, await response.text())
      return null
    }

    const data = await response.json()
    return data.choices[0].message.content
  } catch (err) {
    console.error('Mistral API call failed:', err.message)
    return null
  }
}

/**
 * Call Groq API (fallback LLM — very fast)
 */
async function callGroqAPI(messages, options = {}) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return null

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: options.model || 'openai/gpt-oss-20b',
        messages,
        temperature: options.temperature ?? 0.3,
        max_tokens: options.maxTokens ?? 4096,
        ...(options.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    })

    if (!response.ok) {
      console.error('Groq API error:', response.status, await response.text())
      return null
    }

    const data = await response.json()
    return data.choices[0].message.content
  } catch (err) {
    console.error('Groq API call failed:', err.message)
    return null
  }
}

async function callGeminiAPI(messages, options = {}) {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY
  if (!apiKey) return null

  try {
    const systemMessage = messages.find((message) => message.role === 'system')
    const contents = messages
      .filter((message) => message.role !== 'system')
      .map((message) => ({
        role: message.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: message.content }],
      }))

    const response = await fetch(`${GEMINI_API_URL}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(systemMessage ? { systemInstruction: { parts: [{ text: systemMessage.content }] } } : {}),
        contents,
        generationConfig: {
          temperature: options.temperature ?? 0.3,
          maxOutputTokens: options.maxTokens ?? 4096,
          ...(options.jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    })

    if (!response.ok) {
      console.error('Gemini API error:', response.status, await response.text())
      return null
    }

    const data = await response.json()
    return data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || null
  } catch (err) {
    console.error('Gemini API call failed:', err.message)
    return null
  }
}

/**
 * Main AI call — tries Mistral → Groq → returns null for mock
 */
export async function callAI(messages, options = {}) {
  // Try Mistral first
  let result = await callMistralAPI(messages, options)
  if (result) return result

  // Fallback to Groq
  result = await callGroqAPI(messages, options)
  if (result) return result

  // Final fallback to Google Gemini
  result = await callGeminiAPI(messages, options)
  if (result) return result

  // No AI available
  return null
}

/**
 * Call Mistral Vision API for OCR
 */
export async function callMistralVision(imageBase64, prompt) {
  const apiKey = process.env.MISTRAL_API_KEY
  if (!apiKey) return null

  try {
    const response = await fetch(MISTRAL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'pixtral-12b-2409',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageBase64 } },
          ],
        }],
        max_tokens: 2048,
      }),
    })

    if (!response.ok) {
      console.error('Mistral Vision error:', response.status)
      return null
    }

    const data = await response.json()
    return data.choices[0].message.content
  } catch (err) {
    console.error('Mistral Vision call failed:', err.message)
    return null
  }
}

export async function checkAIProviders() {
  const providers = [
    { name: 'mistral', key: process.env.MISTRAL_API_KEY, url: MISTRAL_API_URL, model: 'mistral-small-latest' },
    { name: 'groq', key: process.env.GROQ_API_KEY, url: GROQ_API_URL, model: 'openai/gpt-oss-20b' },
    { name: 'gemini', key: process.env.GOOGLE_GENERATIVE_AI_API_KEY, url: `${GEMINI_API_URL}?key=${encodeURIComponent(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '')}`, model: null },
  ]

  return Promise.all(providers.map(async (provider) => {
    if (!provider.key) return { name: provider.name, configured: false, working: false }

    try {
      const request = provider.name === 'gemini'
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply with OK.' }] }], generationConfig: { maxOutputTokens: 3 } }),
          }
        : {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${provider.key}`,
            },
            body: JSON.stringify({
              model: provider.model,
              messages: [{ role: 'user', content: 'Reply with OK.' }],
              max_tokens: 3,
            }),
          }
      const response = await fetch(provider.url, request)

      const errorBody = response.ok ? null : (await response.text()).slice(0, 300)
      if (provider.name === 'groq' && response.status === 404) {
        const modelsResponse = await fetch('https://api.groq.com/openai/v1/models', {
          headers: { 'Authorization': `Bearer ${provider.key}` },
        })
        if (modelsResponse.ok) {
          const models = await modelsResponse.json()
          return {
            name: provider.name,
            configured: true,
            working: false,
            status: response.status,
            error: errorBody,
            availableModels: models.data?.map((model) => model.id) || [],
          }
        }
      }
      return { name: provider.name, configured: true, working: response.ok, status: response.status, error: errorBody }
    } catch (error) {
      return { name: provider.name, configured: true, working: false, error: error.cause?.code || error.message }
    }
  }))
}
