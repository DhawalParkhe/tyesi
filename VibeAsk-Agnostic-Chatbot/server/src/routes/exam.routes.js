import { Router } from 'express'
import { callAI } from '../agents/mistralClient.js'

export const examRouter = Router()

const subjectLabels = {
  math: 'Mathematics',
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  computerScience: 'Computer Science',
}

function fallbackQuestions(subject, topic) {
  const bank = {
    math: [
      ['Which rule is most useful when differentiating a composite function?', ['Product rule', 'Chain rule', 'Quotient rule', 'Remainder theorem'], 1],
      ['A derivative represents:', ['Area under a curve', 'Instantaneous rate of change', 'A constant total', 'The number of roots'], 1],
      ['Before finalising a calculation, the best check is to:', ['Ignore units', 'Check reasonableness and units', 'Round every intermediate value', 'Use a new formula'], 1],
    ],
    physics: [
      ['The SI unit of force is:', ['Joule', 'Watt', 'Newton', 'Pascal'], 2],
      ['Newton’s second law relates force to:', ['Mass and acceleration', 'Energy and time', 'Charge and voltage', 'Pressure and volume'], 0],
      ['A reliable physics answer should always be checked for:', ['Colour', 'Units and direction', 'Handwriting', 'Question length'], 1],
    ],
    chemistry: [
      ['A balanced chemical equation obeys:', ['Conservation of mass', 'Conservation of colour', 'Boyle’s law only', 'Ohm’s law'], 0],
      ['pH is a measure related to:', ['Temperature', 'Acidity', 'Mass', 'Density'], 1],
      ['The first step in a stoichiometry problem is usually to:', ['Guess the product', 'Balance the equation', 'Convert to kelvin', 'Draw a graph'], 1],
    ],
    biology: [
      ['DNA primarily stores:', ['Thermal energy', 'Genetic information', 'Oxygen', 'Cell walls'], 1],
      ['The basic unit of life is the:', ['Tissue', 'Organ', 'Cell', 'Chromosome'], 2],
      ['A strong biology response connects structure with:', ['Function', 'Font size', 'Colour', 'Date'], 0],
    ],
  }
  const selected = bank[subject] || bank.math
  return selected.map(([text, options, correctIndex], index) => ({
    id: `fallback-${index + 1}`,
    text,
    options,
    correctIndex,
    explanation: `This checks a core idea related to ${topic || subjectLabels[subject] || 'the topic'}.`,
  }))
}

examRouter.post('/generate', async (req, res) => {
  try {
    const { question = '', subject = 'math', topic = '' } = req.body
    const prompt = `Create exactly 5 fair multiple-choice revision questions based on this student question and its topic. Include a mix of understanding and application. Return ONLY valid JSON with exactly this structure: {"questions":[{"text":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"..."}]}. correctIndex must be 0-3. Do not include the answer in the question text.\nSubject: ${subjectLabels[subject] || subject}\nTopic: ${topic}\nStudent question: ${question}`
    const response = await callAI([
      { role: 'system', content: 'You create accurate, age-appropriate academic multiple choice assessments. Return valid JSON only.' },
      { role: 'user', content: prompt },
    ], { jsonMode: true })
    let questions = []
    if (response) {
      try {
        const cleaned = response.replace(/```json|```/gi, '').trim()
        const start = cleaned.indexOf('{')
        const end = cleaned.lastIndexOf('}')
        const parsed = JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned)
        const generatedQuestions = Array.isArray(parsed) ? parsed : parsed.questions
        if (Array.isArray(generatedQuestions)) {
          questions = generatedQuestions.slice(0, 5).map((item, index) => ({
            id: `generated-${index + 1}`,
            text: item.text,
            options: Array.isArray(item.options) ? item.options.slice(0, 4) : [],
            correctIndex: Number(item.correctIndex),
            explanation: item.explanation || 'Review the underlying concept and try a similar problem.',
          })).filter(item => item.text && item.options.length === 4 && item.correctIndex >= 0 && item.correctIndex < 4)
        }
      } catch { /* use the reliable local fallback */ }
    }
    if (questions.length < 3) questions = fallbackQuestions(subject, topic)
    res.json({ title: `${topic || subjectLabels[subject] || 'Topic'} Assessment`, durationMinutes: 10, questions, provider: response && questions[0]?.id.startsWith('generated') ? 'live' : 'fallback' })
  } catch (error) {
    res.json({ title: `${topic || subjectLabels[subject] || 'Topic'} Assessment`, durationMinutes: 10, questions: fallbackQuestions(subject, topic), provider: 'fallback' })
  }
})
