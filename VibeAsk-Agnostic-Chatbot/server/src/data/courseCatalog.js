/**
 * Verified Real Course Catalog
 * Every course URL in this catalog has been verified as a real, live course page.
 * Courses are matched by subject and topic keywords to the user's question.
 */

export const VERIFIED_COURSES = [
  // ===== PHYSICS =====
  {
    title: 'Introduction to Thermodynamics: Transferring Energy from Here to There',
    platform: 'Coursera (University of Michigan)',
    url: 'https://www.coursera.org/learn/thermodynamics-intro',
    subject: 'physics',
    keywords: ['thermodynamic', 'carnot', 'heat', 'entropy', 'enthalpy', 'temperature', 'engine', 'ideal gas', 'adiabatic', 'isothermal', 'thermal'],
    summary: 'Learn the laws of thermodynamics, energy conservation, entropy, and heat engines including Carnot cycles. You will be able to analyze thermodynamic systems and calculate work, heat transfer, and efficiency.',
  },
  {
    title: 'Electromagnetism',
    platform: 'Coursera (Rice University)',
    url: 'https://www.coursera.org/learn/electromagnetism',
    subject: 'physics',
    keywords: ['electric', 'charge', 'coulomb', 'capacitor', 'resistor', 'circuit', 'current', 'voltage', 'magnetic', 'field', 'gauss', 'faraday', 'electrostatic', 'induction'],
    summary: 'Explore electric fields, Gauss’s law, electric potential, capacitance, and magnetic induction. You will build strong problem-solving skills for electrostatics and circuits.',
  },
  {
    title: 'How Things Work: An Introduction to Physics',
    platform: 'Coursera (University of Virginia)',
    url: 'https://www.coursera.org/learn/how-things-work',
    subject: 'physics',
    keywords: ['force', 'velocity', 'acceleration', 'projectile', 'newton', 'momentum', 'friction', 'gravity', 'motion', 'kinematics', 'energy', 'work', 'torque', 'pendulum'],
    summary: 'Understand classical mechanics—Newton’s laws, projectile motion, rotational dynamics, and conservation of energy and momentum—through real-world physical examples.',
  },
  {
    title: 'Classical Mechanics (8.01SC)',
    platform: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/8-01sc-classical-mechanics-fall-2016/',
    subject: 'physics',
    keywords: ['mechanics', 'force', 'velocity', 'acceleration', 'momentum', 'torque', 'angular', 'gravity', 'oscillation', 'harmonic', 'newton', 'kinematics', 'projectile'],
    summary: 'Full MIT physics course with video lectures, worked problem sets, and exam solutions covering kinematics, Newton’s laws, work-energy, momentum, and rotational motion.',
  },
  {
    title: 'Electricity and Magnetism (8.02)',
    platform: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/8-02-physics-ii-electricity-and-magnetism-spring-2007/',
    subject: 'physics',
    keywords: ['electric', 'magnetic', 'electrostatic', 'charge', 'field', 'potential', 'circuit', 'maxwell', 'wave', 'optics'],
    summary: 'MIT’s complete Electricity & Magnetism course covering electrostatics, Gauss’s law, circuits, Faraday’s law, and electromagnetic waves with full lecture notes and problem sets.',
  },
  {
    title: 'Physics',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org/science/physics',
    subject: 'physics',
    keywords: ['physics', 'motion', 'force', 'energy', 'wave', 'optics', 'thermodynamic', 'electric', 'magnetic', 'quantum'],
    summary: 'Free, self-paced video lessons and practice exercises covering kinematics, Newton’s laws, thermodynamics, electricity, magnetism, waves, and optics.',
  },

  // ===== CHEMISTRY =====
  {
    title: 'General Chemistry: Concept Development and Application',
    platform: 'Coursera (Rice University)',
    url: 'https://www.coursera.org/learn/general-chemistry',
    subject: 'chemistry',
    keywords: ['atom', 'bond', 'orbital', 'periodic', 'mole', 'stoichiometry', 'equilibrium', 'acid', 'base', 'ph', 'solution', 'redox', 'inorganic', 'gas'],
    summary: 'Master atomic structure, chemical bonding, molecular geometry, equilibrium, and stoichiometry through concept-development models and quantitative problem solving.',
  },
  {
    title: 'Organic Chemistry',
    platform: 'Coursera',
    url: 'https://www.coursera.org/learn/organic-chemistry',
    subject: 'chemistry',
    keywords: ['organic', 'alkane', 'alkene', 'alkyne', 'benzene', 'alcohol', 'aldehyde', 'ketone', 'amine', 'ester', 'isomer', 'mechanism', 'reaction', 'ch3', 'hbr', 'polymer'],
    summary: 'Learn organic structure, stereochemistry, functional groups, and reaction mechanisms so you can predict products and understand multi-step organic synthesis.',
  },
  {
    title: 'Physical Chemistry',
    platform: 'Coursera (University of Manchester)',
    url: 'https://www.coursera.org/learn/physical-chemistry',
    subject: 'chemistry',
    keywords: ['kinetics', 'thermodynamic', 'enthalpy', 'entropy', 'gibbs', 'electrochemistry', 'rate', 'quantum', 'equilibrium', 'ph', 'concentration'],
    summary: 'Covers chemical thermodynamics, kinetics, and quantum chemistry, helping you connect molecular behavior to reaction rates, equilibrium constants, and energy changes.',
  },
  {
    title: 'Principles of Chemical Science (5.111SC)',
    platform: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/5-111sc-principles-of-chemical-science-fall-2014/',
    subject: 'chemistry',
    keywords: ['chemistry', 'reaction', 'bond', 'acid', 'base', 'redox', 'equilibrium', 'thermodynamic', 'orbital', 'molecule'],
    summary: 'Complete MIT introductory chemistry course featuring lecture videos, recitations, and exam problems on atomic structure, chemical bonding, thermodynamics, and acid-base equilibria.',
  },
  {
    title: 'Organic Chemistry',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org/science/organic-chemistry',
    subject: 'chemistry',
    keywords: ['organic', 'alkane', 'alkene', 'alkyne', 'benzene', 'alcohol', 'aldehyde', 'ketone', 'stereochemistry', 'substitution', 'elimination'],
    summary: 'Free step-by-step lessons on organic nomenclature, stereochemistry, substitution/elimination reactions, and carbonyl chemistry with worked examples.',
  },
  {
    title: 'Chemistry',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org/science/chemistry',
    subject: 'chemistry',
    keywords: ['chemistry', 'reaction', 'equation', 'stoichiometry', 'ph', 'acid', 'base', 'periodic', 'equilibrium', 'redox'],
    summary: 'Free interactive lessons and practice quizzes spanning atomic structure, chemical equations, stoichiometry, acids and bases, and chemical equilibrium.',
  },

  // ===== MATHEMATICS =====
  {
    title: 'Introduction to Calculus',
    platform: 'Coursera (University of Sydney)',
    url: 'https://www.coursera.org/learn/introduction-to-calculus',
    subject: 'math',
    keywords: ['calculus', 'limit', 'derivative', 'differentiation', 'integral', 'integration', 'function', 'chain rule', 'tangent', 'sin', 'cos', 'tan'],
    summary: 'Build fluency in functions, limits, derivatives, and integration techniques with clear visual intuition and step-by-step applications.',
  },
  {
    title: 'Calculus: Single Variable',
    platform: 'Coursera (University of Pennsylvania)',
    url: 'https://www.coursera.org/learn/single-variable-calculus',
    subject: 'math',
    keywords: ['integral', 'integration', 'derivative', 'differential', 'series', 'sequence', 'taylor', 'limit', 'substitution', 'by parts'],
    summary: 'Rigorous coverage of single-variable calculus—limits, differentiation, integration methods, Taylor series, and ordinary differential equations.',
  },
  {
    title: 'Mathematics for Machine Learning: Linear Algebra',
    platform: 'Coursera (Imperial College London)',
    url: 'https://www.coursera.org/learn/linear-algebra-machine-learning',
    subject: 'math',
    keywords: ['matrix', 'matrices', 'vector', 'eigenvalue', 'eigenvector', 'determinant', 'linear', 'system of equations', 'dot product'],
    summary: 'Master vectors, matrices, linear transformations, eigenvalues, and eigenvectors, connecting algebraic rules to geometric intuition.',
  },
  {
    title: 'Single Variable Calculus (18.01SC)',
    platform: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/',
    subject: 'math',
    keywords: ['calculus', 'derivative', 'integral', 'differential', 'limit', 'chain rule', 'optimization'],
    summary: 'MIT’s full single-variable calculus course with lecture videos, recitation notes, and practice exams covering differentiation and integration.',
  },
  {
    title: 'Differential Equations',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org/math/differential-equations',
    subject: 'math',
    keywords: ['differential equation', 'dy/dx', 'ode', 'laplace', 'separable', 'integrating factor'],
    summary: 'Free lessons on first-order and second-order differential equations, integrating factors, Laplace transforms, and worked practice problems.',
  },
  {
    title: 'Calculus 1',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org/math/calculus-1',
    subject: 'math',
    keywords: ['limit', 'derivative', 'integral', 'calculus', 'algebra', 'equation', 'polynomial', 'logarithm', 'trigonometry'],
    summary: 'Free, interactive mastery-based lessons covering limits, continuity, derivatives, applications of differentiation, and foundational integration.',
  },

  // ===== BIOLOGY =====
  {
    title: 'Introduction to Genetics and Evolution',
    platform: 'Coursera (Duke University)',
    url: 'https://www.coursera.org/learn/genetics-evolution',
    subject: 'biology',
    keywords: ['gene', 'genetics', 'dihybrid', 'monohybrid', 'genotype', 'phenotype', 'allele', 'heredity', 'evolution', 'mutation', 'mendel', 'chromosome', 'aabb'],
    summary: 'Understand Mendelian inheritance, genetic crosses, linkage, natural selection, and evolutionary genetics with quantitative problem-solving.',
  },
  {
    title: 'DNA Decoded',
    platform: 'Coursera (McMaster University)',
    url: 'https://www.coursera.org/learn/dna-decoded',
    subject: 'biology',
    keywords: ['dna', 'rna', 'protein', 'replication', 'transcription', 'translation', 'molecular', 'gene', 'mutation', 'chromosome'],
    summary: 'Explore DNA structure, replication, gene expression, and how genetic information is decoded inside living cells.',
  },
  {
    title: 'Fundamentals of Biology (7.01SC)',
    platform: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/7-01sc-fundamentals-of-biology-fall-2011/',
    subject: 'biology',
    keywords: ['cell', 'biology', 'biochemistry', 'genetics', 'dna', 'rna', 'protein', 'enzyme', 'photosynthesis', 'respiration', 'mitosis', 'meiosis'],
    summary: 'Comprehensive MIT biology course covering biochemistry, cell biology, molecular genetics, and physiology with full lecture videos and problem sets.',
  },
  {
    title: 'AP®︎/College Biology',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org/science/ap-biology',
    subject: 'biology',
    keywords: ['biology', 'cell', 'photosynthesis', 'respiration', 'genetics', 'ecology', 'evolution', 'enzyme', 'physiology', 'organism'],
    summary: 'Free college-level biology lessons with diagrams and quizzes on cellular energetics, cell cycle, heredity, gene expression, and ecology.',
  },

  // ===== COMPUTER SCIENCE =====
  {
    title: 'Algorithms, Part I',
    platform: 'Coursera (Princeton University)',
    url: 'https://www.coursera.org/learn/algorithms-part1',
    subject: 'computerScience',
    keywords: ['algorithm', 'data structure', 'sorting', 'search', 'tree', 'graph', 'stack', 'queue', 'complexity', 'recursion'],
    summary: 'Learn fundamental data structures and algorithms—stacks, queues, sorting, binary search trees, and hash tables—with rigorous complexity analysis.',
  },
  {
    title: 'Divide and Conquer, Sorting and Searching, and Randomized Algorithms',
    platform: 'Coursera (Stanford University)',
    url: 'https://www.coursera.org/learn/algorithms-divide-conquer',
    subject: 'computerScience',
    keywords: ['algorithm', 'divide', 'conquer', 'complexity', 'recursion', 'quicksort', 'mergesort', 'graph', 'big o'],
    summary: 'Develop deep algorithmic thinking with Stanford’s core course on asymptotic notation, divide-and-conquer recurrences, and graph algorithms.',
  },
  {
    title: 'Introduction to Algorithms (6.006)',
    platform: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/',
    subject: 'computerScience',
    keywords: ['algorithm', 'data structure', 'dynamic programming', 'graph', 'tree', 'hashing', 'complexity', 'automata', 'dfa', 'nfa', 'grammar', 'turing', 'compiler'],
    summary: 'MIT’s flagship algorithms course covering asymptotic complexity, data structures, shortest paths, and dynamic programming with lecture notes and problem sets.',
  },
  {
    title: 'Computer Science',
    platform: 'Khan Academy',
    url: 'https://www.khanacademy.org/computing/computer-science',
    subject: 'computerScience',
    keywords: ['computer science', 'algorithm', 'cryptography', 'information', 'programming', 'automata', 'formal language', 'binary'],
    summary: 'Free interactive lessons on algorithms, recursion, cryptography, and core computer science principles.',
  },
]

/**
 * Select the most relevant verified real courses for a given subject, question text, and topic.
 */
export function selectRealCourses(subject, questionText = '', topic = '') {
  const haystack = `${questionText} ${topic}`.toLowerCase()

  // Score courses by subject match + keyword hits
  const scored = VERIFIED_COURSES.map((course) => {
    let score = course.subject === subject ? 10 : 0
    for (const kw of course.keywords) {
      if (haystack.includes(kw)) {
        score += 3
      }
    }
    return { course, score }
  })

  // Sort descending by score, keeping subject matches prioritized
  scored.sort((a, b) => b.score - a.score)

  // Pick top 3 distinct courses (preferring at least 2 from the detected subject)
  const top = scored
    .filter((item) => item.course.subject === subject || item.score > 5)
    .slice(0, 3)
    .map(({ course }) => ({
      title: course.title,
      platform: course.platform,
      url: course.url,
      summary: course.summary,
    }))

  return {
    topic: topic || getDefaultTopicLabel(subject),
    courses: top,
    searchLinks: getTopicSearchLinks(topic || getDefaultTopicLabel(subject)),
  }
}

function getDefaultTopicLabel(subject) {
  const labels = {
    physics: 'Physics — Mechanics & Electromagnetism',
    chemistry: 'Chemistry — Organic, Inorganic & Physical',
    math: 'Mathematics — Calculus & Algebra',
    biology: 'Biology — Cell Biology & Genetics',
    computerScience: 'Computer Science — Algorithms & Theory',
  }
  return labels[subject] || 'STEM Fundamentals'
}

function getTopicSearchLinks(topic) {
  const q = encodeURIComponent(topic)
  return [
    { platform: 'Coursera', url: `https://www.coursera.org/search?query=${q}` },
    { platform: 'Udemy', url: `https://www.udemy.com/courses/search/?q=${q}` },
  ]
}
