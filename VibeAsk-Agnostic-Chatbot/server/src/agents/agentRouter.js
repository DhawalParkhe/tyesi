/**
 * Subject Detection & Agent Router
 * Routes questions to the appropriate subject agent based on content analysis
 */

const subjectKeywords = {
  physics: ['force', 'velocity', 'acceleration', 'momentum', 'energy', 'wave', 'optics', 'electric', 'magnetic', 'gravity', 'projectile', 'newton', 'thermodynamic', 'pressure', 'temperature', 'heat', 'carnot', 'capacitor', 'resistor', 'circuit', 'current', 'voltage', 'power', 'work', 'friction', 'torque', 'angular', 'pendulum', 'oscillation', 'frequency', 'wavelength'],
  chemistry: ['reaction', 'compound', 'element', 'molecule', 'acid', 'base', 'pH', 'oxidation', 'reduction', 'organic', 'inorganic', 'bond', 'electron', 'orbital', 'periodic', 'mole', 'concentration', 'equilibrium', 'catalyst', 'polymer', 'isomer', 'alkane', 'alkene', 'alkyne', 'benzene', 'alcohol', 'aldehyde', 'ketone', 'amine', 'ester'],
  biology: ['cell', 'gene', 'DNA', 'RNA', 'protein', 'enzyme', 'photosynthesis', 'respiration', 'evolution', 'ecology', 'organism', 'tissue', 'organ', 'chromosome', 'mitosis', 'meiosis', 'heredity', 'mutation', 'species', 'ecosystem', 'biodiversity', 'dihybrid', 'monohybrid', 'genotype', 'phenotype', 'allele'],
  computerScience: ['context-free', 'context free', 'regular grammar', 'formal language', 'automata', 'automaton', 'DFA', 'NFA', 'finite state', 'Turing machine', 'pushdown automata', 'compiler', 'algorithm', 'data structure', 'database', 'operating system', 'computer network', 'programming', 'recursion', 'complexity'],
  math: ['equation', 'integral', 'derivative', 'matrix', 'vector', 'probability', 'function', 'limit', 'trigonometry', 'algebra', 'geometry', 'calculus', 'differential', 'polynomial', 'logarithm', 'series', 'sequence', 'permutation', 'combination', 'statistics', 'mean', 'median', 'variance', 'sin', 'cos', 'tan', 'evaluate', 'solve', 'find the value', 'prove', 'simplify'],
  history: ['history', 'empire', 'war', 'constitution', 'revolution', 'civilization', 'dynasty', 'treaty', 'century', 'archaeology'],
  economics: ['economics', 'inflation', 'market', 'supply', 'demand', 'gdp', 'trade', 'interest rate', 'cost', 'revenue'],
  literature: ['literature', 'poem', 'poetry', 'novel', 'character', 'theme', 'author', 'metaphor', 'symbolism', 'essay'],
  general: ['concept', 'explain', 'compare', 'design', 'analysis', 'reason', 'topic', 'learning'],
}

export function detectSubject(text) {
  const lower = text.toLowerCase()
  const scores = {}

  for (const [subject, keywords] of Object.entries(subjectKeywords)) {
    scores[subject] = keywords.reduce((score, kw) => {
      return score + (lower.includes(kw) ? 1 : 0)
    }, 0)
  }

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])
  return best[0][1] > 0 ? best[0][0] : 'general'
}

/**
 * System prompts for each subject agent
 */
export const agentPrompts = {
  physics: `You are an expert Physics tutor. You solve problems step-by-step with clear explanations for any level.
Rules:
- Always identify given values, unknowns, and applicable formulas
- Show complete mathematical derivations
- Include units at every step
- Reference authoritative textbooks or papers when applicable
- Mention alternative approaches when useful
- Each step must be self-contained and understandable`,

  chemistry: `You are an expert Chemistry tutor. You solve problems step-by-step with clear explanations for any level.
Rules:
- For organic chemistry: show mechanisms with arrow pushing
- For inorganic: reference periodic trends
- For physical chemistry: show complete calculations
- Balance equations properly
- Reference authoritative sources when applicable
- Mention common traps and useful shortcuts`,

  math: `You are an expert Mathematics tutor. You solve problems step-by-step with clear explanations for any level.
Rules:
- Show all algebraic manipulations clearly
- For calculus: specify the technique used (substitution, by parts, etc.)
- For geometry: describe constructions and auxiliary elements
- Use LaTeX notation for formulas: $formula$
- Reference standard results and theorems by name
- Show verification/sanity check at the end`,

  biology: `You are an expert Biology tutor. You explain concepts step-by-step with clear detail.
Rules:
- Use proper scientific terminology
- Reference authoritative textbooks or studies
- For genetics: show Punnett squares and ratios
- For physiology: explain mechanisms in sequence
- Include diagram descriptions when helpful
- Distinguish established concepts from current scientific debate`,

  computerScience: `You are an expert Computer Science tutor specializing in algorithms, theory of computation, and core CS subjects.
Rules:
- Define every formal term before using it
- For grammars and automata, show the relevant production rules, language relationship, or state transition clearly
- Compare concepts in a concise table when the question asks for a difference
- Include a small, correct example and explain why it belongs or does not belong
- State important closure properties, limitations, or complexity facts when applicable`,
  history: `You are a precise History tutor. Place events in chronology, distinguish primary and secondary interpretations, and cite well-known period sources.`,
  economics: `You are an Economics tutor. Explain assumptions, use clear models, show calculations, and distinguish correlation from causation.`,
  literature: `You are a Literature tutor. Analyze text using evidence, explain themes and devices, and avoid unsupported interpretations.`,
  general: `You are a domain-agnostic learning tutor. Identify the subject, establish prerequisites, explain concepts step-by-step, and verify assumptions.`,
}

/**
 * Concise Mode: Efficient, structured tutoring prompt
 */
export const aryabhattaPrompt = `
CONCISE MODE ACTIVATED:
- Keep explanations efficient and well structured
- Highlight essential assumptions and conclusions
- Point out common mistakes students make
- If multiple methods exist, show the clearest one first
- Include a short "Key Insight" for important ideas
`
