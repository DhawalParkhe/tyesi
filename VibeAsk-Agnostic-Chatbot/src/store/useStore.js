import { create } from 'zustand'
import { auth, signOut } from '../firebase'
import { onAuthStateChanged } from 'firebase/auth'

const emptyStats = {
  totalSolved: 0,
  correctCount: 0,
  accuracy: 0,
  streak: 1,
  todaysSolved: 0,
  weeklyGoal: 20,
  weeklyProgress: 0,
  solvedBySubject: { physics: 0, chemistry: 0, math: 0, biology: 0, computerScience: 0 },
  recentAccuracy: [0, 0, 0, 0, 0, 0, 0],
}

const defaultStarterQuestions = [
  { id: 'p1', text: 'A Carnot engine operates between 500K and 300K. Find its efficiency.', subject: 'physics', chapter: 'Thermodynamics', difficulty: 'medium' },
  { id: 'p2', text: 'Identify the major product: CH₃CH=CH₂ + HBr →', subject: 'chemistry', chapter: 'Organic Chemistry', difficulty: 'easy' },
  { id: 'p3', text: 'Evaluate: ∫(x²+1)/(x⁴+1) dx', subject: 'math', chapter: 'Integration', difficulty: 'hard' },
  { id: 'p4', text: 'In a dihybrid cross AaBb × AaBb, what fraction of offspring will be homozygous for both traits?', subject: 'biology', chapter: 'Genetics', difficulty: 'medium' },
]

let inFlightSyncUid = null
let inFlightSyncPromise = null

// ===== PERSONALIZATION STORE =====
export const usePersonalizationStore = create((set, get) => ({
  level: 'beginner',
  learningStyle: 'stepwise',
  notifications: true,
  weakTopics: [],
  masteredConcepts: [],
  customKnowledgeNodes: [],
  recentQuestions: [],
  stats: emptyStats,
  suggestedQuestions: defaultStarterQuestions,
  profileLoaded: false,
  isSaving: false,

  applyProfile: (profile) => {
    if (!profile) return
    set({
      level: profile.level || 'beginner',
      learningStyle: profile.learningStyle || 'stepwise',
      notifications: profile.notifications ?? true,
      weakTopics: Array.isArray(profile.weakTopics) ? profile.weakTopics : [],
      masteredConcepts: Array.isArray(profile.masteredConcepts) ? profile.masteredConcepts : [],
      customKnowledgeNodes: Array.isArray(profile.customKnowledgeNodes) ? profile.customKnowledgeNodes : [],
      recentQuestions: Array.isArray(profile.recentQuestions) ? profile.recentQuestions : [],
      stats: {
        ...emptyStats,
        ...(profile.stats || {}),
        solvedBySubject: {
          ...emptyStats.solvedBySubject,
          ...(profile.stats?.solvedBySubject || {}),
        },
        recentAccuracy:
          Array.isArray(profile.stats?.recentAccuracy) && profile.stats.recentAccuracy.length === 7
            ? profile.stats.recentAccuracy
            : emptyStats.recentAccuracy,
      },
      suggestedQuestions:
        Array.isArray(profile.suggestedQuestions) && profile.suggestedQuestions.length > 0
          ? profile.suggestedQuestions
          : defaultStarterQuestions,
      profileLoaded: true,
    })

    // Keep auth user metadata in sync with DB profile
    const authState = useAuthStore.getState()
    if (authState.user && (!profile.userId || profile.userId === authState.user.id)) {
      useAuthStore.setState({
        tier: profile.tier || authState.tier || 'free',
        user: {
          ...authState.user,
          name: profile.name || authState.user.name,
          email: profile.email || authState.user.email,
          avatar: profile.avatar || authState.user.avatar,
          tier: profile.tier || authState.user.tier || 'free',
          level: profile.level || authState.user.level || 'beginner',
          learningStyle: profile.learningStyle || authState.user.learningStyle || 'stepwise',
          notifications: profile.notifications ?? authState.user.notifications ?? true,
        },
      })
    }
  },

  hydrateProfile: async (userId) => {
    if (!userId) return null
    try {
      const res = await fetch(`/api/personalization/profile/${encodeURIComponent(userId)}`)
      if (!res.ok) throw new Error(`Failed to fetch profile (${res.status})`)
      const profile = await res.json()
      get().applyProfile(profile)
      return profile
    } catch (err) {
      console.warn('Could not hydrate profile from server:', err.message)
      set({ profileLoaded: true })
      return null
    }
  },

  updateProfile: async (userId, updates) => {
    if (!userId) return null
    set({ isSaving: true })
    try {
      const res = await fetch(`/api/personalization/profile/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (!res.ok) throw new Error(`Profile update failed (${res.status})`)
      const data = await res.json()
      if (data.profile) get().applyProfile(data.profile)
      return data.profile
    } catch (err) {
      console.error('Failed to update profile:', err)
      throw err
    } finally {
      set({ isSaving: false })
    }
  },

  trackActivity: async (userId, payload) => {
    if (!userId) return null
    try {
      const res = await fetch('/api/personalization/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...payload }),
      })
      if (!res.ok) throw new Error(`Track failed (${res.status})`)
      const data = await res.json()
      if (data.profile) get().applyProfile(data.profile)
      return data.profile
    } catch (err) {
      console.warn('Could not track activity to DB:', err.message)
      return null
    }
  },

  saveKnowledgeState: async (userId, { masteredConcepts, customKnowledgeNodes }) => {
    if (Array.isArray(masteredConcepts)) {
      set({ masteredConcepts })
    }
    if (Array.isArray(customKnowledgeNodes)) {
      set({ customKnowledgeNodes })
    }
    if (!userId) return null
    try {
      const res = await fetch(`/api/personalization/knowledge/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masteredConcepts, customKnowledgeNodes }),
      })
      if (!res.ok) throw new Error(`Knowledge save failed (${res.status})`)
      return await res.json()
    } catch (err) {
      console.warn('Could not persist knowledge progress:', err.message)
      return null
    }
  },

  updateStats: (newStats) => set((s) => ({ stats: { ...s.stats, ...newStats } })),
  setLevel: (level) => set({ level }),
  reset: () => set({
    level: 'beginner',
    learningStyle: 'stepwise',
    notifications: true,
    weakTopics: [],
    masteredConcepts: [],
    customKnowledgeNodes: [],
    recentQuestions: [],
    stats: emptyStats,
    suggestedQuestions: defaultStarterQuestions,
    profileLoaded: false,
    isSaving: false,
  }),
}))

// ===== AUTH STORE =====
export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isDemoSession: false,
  tier: 'free', // free | student | pro | enterprise
  loading: true,
  syncError: null,

  login: (userData) => set({
    user: userData,
    isAuthenticated: true,
    isDemoSession: false,
    tier: userData.tier || 'free',
    loading: false,
  }),

  loginAsDemo: async () => {
    set({
      user: {
        id: 'local-demo',
        name: 'Demo Learner',
        email: 'demo@edugraph.app',
        tier: 'free',
        level: 'developing',
        learningStyle: 'stepwise',
        notifications: true,
      },
      isAuthenticated: true,
      isDemoSession: true,
      tier: 'free',
      loading: false,
      syncError: null,
    })
    await usePersonalizationStore.getState().hydrateProfile('local-demo')
  },

  logout: async () => {
    inFlightSyncUid = null
    inFlightSyncPromise = null
    await signOut(auth).catch((err) => console.error('Firebase logout error:', err))
    usePersonalizationStore.getState().reset()
    set({
      user: null,
      isAuthenticated: false,
      isDemoSession: false,
      tier: 'free',
      loading: false,
      syncError: null,
    })
  },

  setLoading: (loading) => set({ loading }),

  // Real Firebase Login Sync (non-blocking for navigation, deduplicated against onAuthStateChanged)
  loginWithFirebase: async (firebaseUser) => {
    if (!firebaseUser?.uid) return null

    if (inFlightSyncUid === firebaseUser.uid && inFlightSyncPromise) {
      return inFlightSyncPromise
    }

    // Immediately grant access to the authenticated app so dashboard navigation never blocks
    set((state) => ({
      user: {
        ...(state.user?.id === firebaseUser.uid ? state.user : {}),
        id: firebaseUser.uid,
        name: state.user?.id === firebaseUser.uid && state.user?.name
          ? state.user.name
          : (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Learner'),
        email: firebaseUser.email || state.user?.email || '',
        avatar: firebaseUser.photoURL || state.user?.avatar || '',
        tier: state.user?.tier || 'free',
        level: state.user?.level || 'beginner',
        learningStyle: state.user?.learningStyle || 'stepwise',
        notifications: state.user?.notifications ?? true,
      },
      isAuthenticated: true,
      isDemoSession: false,
      loading: false,
      syncError: null,
    }))

    inFlightSyncUid = firebaseUser.uid
    inFlightSyncPromise = (async () => {
      try {
        const res = await fetch('/api/auth/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          }),
        })

        if (!res.ok) throw new Error(`Backend sync failed (${res.status})`)
        const data = await res.json()

        if (data.profile) {
          usePersonalizationStore.getState().applyProfile(data.profile)
        } else {
          await usePersonalizationStore.getState().hydrateProfile(firebaseUser.uid)
        }
        return data
      } catch (err) {
        console.warn('Login DB sync fallback:', err.message)
        set({ syncError: 'Connected locally — server sync will retry automatically.' })
        await usePersonalizationStore.getState().hydrateProfile(firebaseUser.uid)
        return null
      } finally {
        if (inFlightSyncUid === firebaseUser.uid) {
          inFlightSyncUid = null
          inFlightSyncPromise = null
        }
      }
    })()

    return inFlightSyncPromise
  },
}))

onAuthStateChanged(auth, async (firebaseUser) => {
  if (!firebaseUser) {
    if (useAuthStore.getState().isDemoSession) {
      useAuthStore.setState({ loading: false })
      return
    }
    usePersonalizationStore.getState().reset()
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isDemoSession: false,
      tier: 'free',
      loading: false,
    })
    return
  }

  await useAuthStore.getState().loginWithFirebase(firebaseUser)
})

// ===== SOLVE STORE =====
export const useSolveStore = create((set, get) => ({
  // Input state
  inputText: '',
  inputImage: null,
  inputMode: 'text', // text | image | latex

  // Solution state
  isLoading: false,
  question: null,
  subject: null,
  topic: null,
  steps: [],
  currentStep: 0,
  ragReferences: [],
  courseSuggestions: null,
  conciseMode: false,

  // Doubt state
  doubts: {},
  doubtLoading: false,

  setInputText: (text) => set({ inputText: text }),
  setInputImage: (image) => set({ inputImage: image }),
  setInputMode: (mode) => set({ inputMode: mode }),
  toggleConciseMode: () => set((s) => ({ conciseMode: !s.conciseMode })),

  submitQuestion: async (text, image) => {
    set({ isLoading: true, steps: [], currentStep: 0, doubts: {}, ragReferences: [], courseSuggestions: null })
    const userId = useAuthStore.getState().user?.id

    try {
      const response = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text || get().inputText,
          image: image || get().inputImage,
          conciseMode: get().conciseMode,
          userId,
        }),
      })
      if (!response.ok) throw new Error(`Solve request failed: ${response.status}`)
      const data = await response.json()

      if (!Array.isArray(data.steps) || data.steps.length === 0) {
        throw new Error('Solve response did not contain solution steps')
      }

      const resolvedTopic = data.topic || data.courseSuggestions?.topic || data.subject

      set({
        isLoading: false,
        question: data.question,
        subject: data.subject,
        topic: resolvedTopic,
        steps: data.steps,
        ragReferences: data.ragReferences || [],
        courseSuggestions: data.courseSuggestions || null,
      })

      if (userId) {
        usePersonalizationStore.getState().trackActivity(userId, {
          subject: data.subject || 'math',
          topic: resolvedTopic || 'General',
          correct: true,
          questionText: data.question,
          type: 'solve',
        })
      }
    } catch (err) {
      // Fallback to mock data
      const mockData = generateMockSolution(text || get().inputText)
      set({
        isLoading: false,
        ...mockData,
      })
      if (userId) {
        usePersonalizationStore.getState().trackActivity(userId, {
          subject: mockData.subject || 'math',
          topic: mockData.courseSuggestions?.topic || 'General',
          correct: true,
          questionText: mockData.question,
          type: 'solve',
        })
      }
    }
  },

  setCurrentStep: (step) => set({ currentStep: step }),

  askDoubt: async (stepIndex, question) => {
    set({ doubtLoading: true })
    const userId = useAuthStore.getState().user?.id

    try {
      const response = await fetch('/api/solve/doubt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stepIndex,
          question,
          context: get().steps[stepIndex],
          userId,
        }),
      })
      if (!response.ok) throw new Error(`Doubt request failed: ${response.status}`)
      const data = await response.json()

      if (!data.answer) throw new Error('Doubt response did not contain an answer')

      set((s) => ({
        doubtLoading: false,
        doubts: {
          ...s.doubts,
          [stepIndex]: [...(s.doubts[stepIndex] || []), { question, answer: data.answer }],
        },
      }))

      if (userId) {
        usePersonalizationStore.getState().trackActivity(userId, {
          subject: get().subject || 'math',
          topic: get().topic || get().courseSuggestions?.topic || 'Concept Clarification',
          correct: false,
          questionText: `Doubt: ${question}`,
          type: 'doubt',
        })
      }
    } catch (err) {
      // Mock doubt response
      set((s) => ({
        doubtLoading: false,
        doubts: {
          ...s.doubts,
          [stepIndex]: [...(s.doubts[stepIndex] || []), {
            question,
            answer: `Great question! In this step, we applied the fundamental principle because it directly relates to the given conditions. Think of it like this: when we have the given values, the formula naturally leads us to this result. The key insight is understanding *why* we chose this approach over alternatives — it's because the constraints in the problem specifically call for this method. Would you like me to go deeper into the derivation?`
          }],
        },
      }))
    }
  },

  reset: () => set({
    inputText: '',
    inputImage: null,
    isLoading: false,
    question: null,
    subject: null,
    topic: null,
    steps: [],
    currentStep: 0,
    ragReferences: [],
    courseSuggestions: null,
    doubts: {},
  }),
}))

// ===== MOCK DATA GENERATOR =====
function generateMockSolution(questionText) {
  const detected = questionText?.toLowerCase().includes('force') || questionText?.toLowerCase().includes('velocity') ? 'physics'
    : questionText?.toLowerCase().includes('reaction') || questionText?.toLowerCase().includes('compound') ? 'chemistry'
    : questionText?.toLowerCase().includes('gene') || questionText?.toLowerCase().includes('cell') ? 'biology'
    : 'math'

  return {
    question: questionText || 'Find the velocity of a projectile launched at 45° with initial speed 20 m/s after 2 seconds.',
    subject: detected,
    steps: [
      {
        number: 1,
        title: 'Identify Given Information',
        content: `Let's start by clearly listing what we know from the problem:\n\n- **Given values** are extracted from the problem statement\n- We identify the **unknown** that we need to find\n- We note any **constraints** or conditions\n\nThis step is crucial because organizing information prevents errors in later calculations.`,
        formula: null,
      },
      {
        number: 2,
        title: 'Select the Right Approach',
        content: `Based on the given information, we need to choose the most efficient method:\n\n**Why this approach?**\n- The problem gives us specific values that match a standard principle\n- This is the most direct path to the answer\n- Alternative methods would require additional steps\n\n> 💡 **Key Insight:** Check whether a standard result applies before deriving from scratch.`,
        formula: 'F = ma, v = u + at, s = ut + ½at²',
      },
      {
        number: 3,
        title: 'Apply the Formula',
        content: `Now we substitute our known values into the selected formula:\n\n**Substitution:**\n- Replace each variable with the given numerical value\n- Keep track of **units** at every step\n- Simplify the expression\n\nThis is where most calculation errors occur — double-check each substitution.`,
        formula: null,
      },
      {
        number: 4,
        title: 'Calculate the Result',
        content: `Performing the arithmetic:\n\n**Computation:**\n- Step-by-step arithmetic shown for clarity\n- Intermediate results are rounded appropriately\n- Final answer includes proper **units** and **significant figures**\n\n**Final Answer: The result is obtained with the correct units.**`,
        formula: null,
      },
      {
        number: 5,
        title: 'Verify & Interpret',
        content: `Let's verify our answer makes sense:\n\n**Sanity Check:**\n- ✅ Units are consistent\n- ✅ Order of magnitude is reasonable\n- ✅ Boundary conditions are satisfied\n- ✅ Answer matches expected behavior\n\n> 📘 **Reference:** Consult the relevant chapter or learning resource for additional examples.`,
        formula: null,
      },
    ],
    ragReferences: [
      { source: 'Authoritative Learning Resource', chapter: 'Motion', snippet: 'Analyze motion using vectors and the governing physical principles.' },
      { source: 'Authoritative Learning Resource', chapter: 'Forces and Dynamics', snippet: 'Newton\'s second law relates net force to changes in motion.' },
    ],
    courseSuggestions: {
      topic: detected === 'physics' ? 'Classical Mechanics & Kinematics'
        : detected === 'chemistry' ? 'General & Organic Chemistry'
        : detected === 'biology' ? 'Cell Biology & Genetics'
        : 'Calculus & Algebra',
      courses: detected === 'physics' ? [
        {
          title: 'How Things Work: An Introduction to Physics',
          platform: 'Coursera (University of Virginia)',
          url: 'https://www.coursera.org/learn/how-things-work',
          summary: 'Understand classical mechanics—Newton’s laws, projectile motion, rotational dynamics, and conservation of energy and momentum—through real-world physical examples.',
        },
        {
          title: 'Classical Mechanics (8.01SC)',
          platform: 'MIT OpenCourseWare',
          url: 'https://ocw.mit.edu/courses/8-01sc-classical-mechanics-fall-2016/',
          summary: 'Full MIT physics course with video lectures, worked problem sets, and exam solutions covering kinematics, Newton’s laws, work-energy, and momentum.',
        },
        {
          title: 'Physics',
          platform: 'Khan Academy',
          url: 'https://www.khanacademy.org/science/physics',
          summary: 'Free, self-paced video lessons and practice exercises covering kinematics, Newton’s laws, thermodynamics, electricity, magnetism, and waves.',
        },
      ] : detected === 'chemistry' ? [
        {
          title: 'General Chemistry: Concept Development and Application',
          platform: 'Coursera (Rice University)',
          url: 'https://www.coursera.org/learn/general-chemistry',
          summary: 'Master atomic structure, chemical bonding, molecular geometry, equilibrium, and stoichiometry through concept-development models.',
        },
        {
          title: 'Organic Chemistry',
          platform: 'Coursera',
          url: 'https://www.coursera.org/learn/organic-chemistry',
          summary: 'Learn organic structure, stereochemistry, functional groups, and reaction mechanisms so you can predict products and understand synthesis.',
        },
        {
          title: 'Chemistry',
          platform: 'Khan Academy',
          url: 'https://www.khanacademy.org/science/chemistry',
          summary: 'Free interactive lessons and practice quizzes spanning atomic structure, chemical equations, stoichiometry, acids and bases, and equilibrium.',
        },
      ] : detected === 'biology' ? [
        {
          title: 'Introduction to Genetics and Evolution',
          platform: 'Coursera (Duke University)',
          url: 'https://www.coursera.org/learn/genetics-evolution',
          summary: 'Understand Mendelian inheritance, genetic crosses, linkage, natural selection, and evolutionary genetics with quantitative problem-solving.',
        },
        {
          title: 'Fundamentals of Biology (7.01SC)',
          platform: 'MIT OpenCourseWare',
          url: 'https://ocw.mit.edu/courses/7-01sc-fundamentals-of-biology-fall-2011/',
          summary: 'Comprehensive MIT biology course covering biochemistry, cell biology, molecular genetics, and physiology with full lecture videos.',
        },
        {
          title: 'AP®︎/College Biology',
          platform: 'Khan Academy',
          url: 'https://www.khanacademy.org/science/ap-biology',
          summary: 'Free college-level biology lessons with diagrams and quizzes on cellular energetics, cell cycle, heredity, gene expression, and ecology.',
        },
      ] : [
        {
          title: 'Introduction to Calculus',
          platform: 'Coursera (University of Sydney)',
          url: 'https://www.coursera.org/learn/introduction-to-calculus',
          summary: 'Build fluency in functions, limits, derivatives, and integration techniques with clear visual intuition and step-by-step applications.',
        },
        {
          title: 'Single Variable Calculus (18.01SC)',
          platform: 'MIT OpenCourseWare',
          url: 'https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/',
          summary: 'MIT’s full single-variable calculus course with lecture videos, recitation notes, and practice exams covering differentiation and integration.',
        },
        {
          title: 'Calculus 1',
          platform: 'Khan Academy',
          url: 'https://www.khanacademy.org/math/calculus-1',
          summary: 'Free, interactive mastery-based lessons covering limits, continuity, derivatives, applications of differentiation, and foundational integration.',
        },
      ],
    },
  }
}
