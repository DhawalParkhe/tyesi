import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore, usePersonalizationStore } from '../store/useStore'
import { RiAlarmWarningLine, RiCameraLine, RiCheckboxCircleLine, RiErrorWarningLine, RiFullscreenLine, RiLock2Line, RiMicLine, RiShieldCheckLine, RiTimerLine } from 'react-icons/ri'

const letters = ['A', 'B', 'C', 'D']

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`
}

export default function ExamPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [exam, setExam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [phase, setPhase] = useState('setup')
  const [answers, setAnswers] = useState({})
  const [activeIndex, setActiveIndex] = useState(0)
  const [remainingSeconds, setRemainingSeconds] = useState(600)
  const [events, setEvents] = useState([])
  const [permissionError, setPermissionError] = useState('')
  const [result, setResult] = useState(null)

  const question = params.get('question') || 'General revision assessment'
  const subject = params.get('subject') || 'math'
  const topic = params.get('topic') || ''

  const stopProctoring = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
  }, [])

  const addEvent = useCallback((type, detail) => {
    setEvents(previous => [...previous, { type, detail, at: new Date().toLocaleTimeString() }])
  }, [])

  const finishExam = useCallback((reason = 'Submitted') => {
    setPhase(current => {
      if (current !== 'active') return current
      const score = exam.questions.reduce((total, item, index) => total + (answers[index] === item.correctIndex ? 1 : 0), 0)
      setResult({ score, total: exam.questions.length, reason })
      const userId = useAuthStore.getState().user?.id
      if (userId) {
        usePersonalizationStore.getState().trackActivity(userId, {
          subject,
          topic: topic || exam.title || subject,
          correct: score >= Math.ceil(exam.questions.length / 2),
          score,
          totalQuestions: exam.questions.length,
          questionText: exam.title || question,
          type: 'exam',
        })
      }
      stopProctoring()
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      return 'complete'
    })
  }, [answers, exam, question, stopProctoring, subject, topic])

  useEffect(() => {
    fetch('/api/exams/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, subject, topic }) })
      .then(response => response.ok ? response.json() : Promise.reject(new Error('Could not prepare assessment')))
      .then(data => { setExam(data); setRemainingSeconds(data.durationMinutes * 60) })
      .catch(() => setPermissionError('The assessment could not be prepared. Please return to the answer and try again.'))
      .finally(() => setLoading(false))
  }, [question, subject, topic])

  useEffect(() => () => stopProctoring(), [stopProctoring])

  useEffect(() => {
    if (phase === 'active' && videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current
  }, [phase])

  useEffect(() => {
    if (phase !== 'active') return undefined
    const interval = window.setInterval(() => setRemainingSeconds(value => value > 0 ? value - 1 : 0), 1000)
    return () => window.clearInterval(interval)
  }, [phase])

  useEffect(() => {
    if (phase === 'active' && remainingSeconds === 0) finishExam('Time limit reached')
  }, [phase, remainingSeconds, finishExam])

  useEffect(() => {
    if (phase !== 'active') return undefined
    const detectFocusLoss = () => {
      if (document.hidden) {
        addEvent('Focus lost', 'The assessment tab was hidden.')
        setEvents(previous => {
          const focusLosses = previous.filter(event => event.type === 'Focus lost').length + 1
          if (focusLosses >= 3) window.setTimeout(() => finishExam('Automatically submitted after repeated focus loss'), 0)
          return previous
        })
      }
    }
    const fullscreenChange = () => {
      if (!document.fullscreenElement) addEvent('Full screen exited', 'Full screen was exited during the assessment.')
    }
    const prevent = event => event.preventDefault()
    const preventKeys = event => {
      if ((event.ctrlKey || event.metaKey) && ['c', 'v', 'x', 'p', 's', 'u'].includes(event.key.toLowerCase())) event.preventDefault()
    }
    document.addEventListener('visibilitychange', detectFocusLoss)
    document.addEventListener('fullscreenchange', fullscreenChange)
    document.addEventListener('contextmenu', prevent)
    document.addEventListener('copy', prevent)
    document.addEventListener('cut', prevent)
    document.addEventListener('keydown', preventKeys)
    return () => {
      document.removeEventListener('visibilitychange', detectFocusLoss)
      document.removeEventListener('fullscreenchange', fullscreenChange)
      document.removeEventListener('contextmenu', prevent)
      document.removeEventListener('copy', prevent)
      document.removeEventListener('cut', prevent)
      document.removeEventListener('keydown', preventKeys)
    }
  }, [phase, addEvent, finishExam])

  const startAssessment = async () => {
    setPermissionError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      await document.documentElement.requestFullscreen()
      setPhase('active')
    } catch (error) {
      stopProctoring()
      setPermissionError('Camera, microphone, and full-screen permission are required to start this assessment. Please allow them and try again.')
    }
  }

  if (loading) return <div className="min-h-screen pt-24 flex items-center justify-center text-dark-300">Preparing your assessment…</div>
  if (permissionError && !exam) return <div className="min-h-screen pt-24 px-6 text-center"><p className="text-accent-rose">{permissionError}</p><button className="btn-secondary mt-5" onClick={() => navigate('/solve')}>Return to Solve</button></div>

  if (phase === 'complete') return (
    <div className="min-h-screen bg-dark-900 pt-24 pb-12 px-6"><div className="max-w-2xl mx-auto card p-8 text-center">
      <RiCheckboxCircleLine className="text-5xl text-accent-emerald mx-auto mb-4" />
      <h1 className="text-3xl font-bold text-white">Assessment complete</h1>
      <p className="text-dark-300 mt-2">{result.reason}</p>
      <div className="my-7 p-6 rounded-2xl bg-dark-700/50"><p className="text-5xl font-bold gradient-text">{result.score}/{result.total}</p><p className="text-sm text-dark-300 mt-2">questions answered correctly</p></div>
      <div className="text-left p-4 rounded-xl border border-dark-600 bg-dark-800/60"><p className="font-semibold">Proctoring activity</p><p className="text-sm text-dark-300 mt-1">{events.length ? `${events.length} event${events.length === 1 ? '' : 's'} recorded during this attempt.` : 'No browser-focus or full-screen events recorded.'}</p></div>
      <button className="btn-primary mt-7" onClick={() => navigate('/solve')}>Return to answers</button>
    </div></div>
  )

  const current = exam.questions[activeIndex]
  return (
    <div className="min-h-screen bg-dark-900 pt-24 pb-10 px-6 select-none">
      <div className="max-w-6xl mx-auto">
        {phase === 'setup' ? <div className="max-w-2xl mx-auto card p-7">
          <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center mb-5"><RiShieldCheckLine className="text-2xl text-white" /></div>
          <h1 className="text-3xl font-bold">Proctored <span className="gradient-text">MCQ Assessment</span></h1>
          <p className="text-dark-300 mt-3">{exam.title} · {exam.questions.length} questions · {exam.durationMinutes} minutes</p>
          <div className="grid sm:grid-cols-3 gap-3 my-7">
            {[['Camera', RiCameraLine], ['Microphone', RiMicLine], ['Full screen', RiFullscreenLine]].map(([label, Icon]) => <div key={label} className="p-4 rounded-xl bg-dark-700/50 border border-dark-600 text-center"><Icon className="text-xl text-accent-cyan mx-auto mb-2" /><span className="text-sm font-medium">{label} required</span></div>)}
          </div>
          <div className="p-4 rounded-xl bg-accent-amber/10 border border-accent-amber/20 text-sm text-dark-200"><RiErrorWarningLine className="inline mr-2 text-accent-amber" />This browser assessment detects tab/focus changes and full-screen exits; browsers cannot technically block every possible app or tab switch. Camera and microphone streams are used only for live permission verification in this version and are not recorded.</div>
          {permissionError && <p className="text-sm text-accent-rose mt-4">{permissionError}</p>}
          <button className="btn-primary mt-6 w-full flex justify-center items-center gap-2" onClick={startAssessment}><RiLock2Line /> Allow permissions & start assessment</button>
          <button className="text-sm text-dark-400 hover:text-white mt-4 w-full" onClick={() => navigate('/solve')}>Cancel</button>
        </div> : <>
          <div className="flex items-center justify-between mb-6"><div><p className="text-sm text-accent-cyan font-semibold">PROCTORED MODE</p><h1 className="text-xl font-bold">{exam.title}</h1></div><div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${remainingSeconds < 60 ? 'text-accent-rose border-accent-rose/30 bg-accent-rose/10' : 'text-white border-dark-600 bg-dark-800'}`}><RiTimerLine /> <span className="font-mono font-bold">{formatTime(remainingSeconds)}</span></div></div>
          <div className="grid lg:grid-cols-[1fr_280px] gap-6"><main className="card p-7"><div className="flex justify-between text-sm text-dark-300 mb-7"><span>Question {activeIndex + 1} of {exam.questions.length}</span><span>{Object.keys(answers).length}/{exam.questions.length} answered</span></div><h2 className="text-xl font-semibold leading-relaxed">{current.text}</h2><div className="space-y-3 mt-7">{current.options.map((option, index) => <button key={index} onClick={() => setAnswers(previous => ({ ...previous, [activeIndex]: index }))} className={`w-full text-left p-4 rounded-xl border transition-all flex gap-3 ${answers[activeIndex] === index ? 'border-accent-cyan bg-accent-cyan/10 text-white' : 'border-dark-600 bg-dark-800/50 hover:border-dark-400 text-dark-200'}`}><span className="w-6 h-6 rounded-full bg-dark-700 flex items-center justify-center text-xs flex-shrink-0">{letters[index]}</span>{option}</button>)}</div><div className="flex justify-between mt-8"><button className="btn-secondary" disabled={activeIndex === 0} onClick={() => setActiveIndex(value => value - 1)}>Previous</button>{activeIndex === exam.questions.length - 1 ? <button className="btn-primary" onClick={() => finishExam()}>Submit assessment</button> : <button className="btn-primary" onClick={() => setActiveIndex(value => value + 1)}>Next question</button>}</div></main>
          <aside className="space-y-4"><div className="card p-4"><div className="flex items-center gap-2 mb-3"><RiCameraLine className="text-accent-emerald" /><span className="font-semibold text-sm">Monitoring active</span></div><video ref={videoRef} autoPlay muted playsInline className="w-full rounded-lg bg-black aspect-video object-cover" /><p className="text-xs text-dark-400 mt-2">Live preview stays on this device.</p></div><div className="card p-4"><p className="font-semibold text-sm mb-3">Question navigator</p><div className="grid grid-cols-5 gap-2">{exam.questions.map((_, index) => <button key={index} onClick={() => setActiveIndex(index)} className={`h-9 rounded-lg text-sm ${activeIndex === index ? 'gradient-bg text-white' : answers[index] !== undefined ? 'bg-accent-emerald/20 text-accent-emerald' : 'bg-dark-700 text-dark-300'}`}>{index + 1}</button>)}</div></div>{events.length > 0 && <div className="p-4 rounded-xl border border-accent-amber/30 bg-accent-amber/10"><p className="text-sm font-semibold text-accent-amber"><RiAlarmWarningLine className="inline mr-1" /> {events.length} proctoring event{events.length > 1 ? 's' : ''}</p></div>}</aside></div>
        </>}
      </div>
    </div>
  )
}
