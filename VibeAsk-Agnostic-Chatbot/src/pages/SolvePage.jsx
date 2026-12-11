import { useState, useEffect, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { useSolveStore } from '../store/useStore'
import {
  RiImageAddLine, RiSendPlaneFill, RiQuestionLine, RiLightbulbLine,
  RiBookOpenLine, RiArrowDownSLine, RiLoader4Line, RiFlashlightLine,
  RiCloseLine, RiCheckLine, RiMagicLine, RiMicLine, RiGraduationCapLine,
  RiExternalLinkLine, RiPlayCircleLine
} from 'react-icons/ri'
import { HiOutlinePhotograph } from 'react-icons/hi'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import VoiceTutor from '../components/VoiceTutor'
import VideoGenerator from '../components/VideoGenerator'

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
}

const subjectConfig = {
  physics: { label: 'Physics', color: '#6366f1', badge: 'badge-physics' },
  chemistry: { label: 'Chemistry', color: '#10b981', badge: 'badge-chemistry' },
  math: { label: 'Math', color: '#f59e0b', badge: 'badge-math' },
  biology: { label: 'Biology', color: '#ec4899', badge: 'badge-biology' },
  computerScience: { label: 'Computer Science', color: '#22d3ee', badge: 'badge-computer-science' },
}

const platformColors = {
  'Coursera': { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  'Udemy': { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/20' },
  'Khan Academy': { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  'MIT OpenCourseWare': { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' },
  'YouTube': { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' },
}

function getPlatformStyle(platform) {
  for (const [key, style] of Object.entries(platformColors)) {
    if (platform?.includes(key)) return style
  }
  return { bg: 'bg-accent-blue/10', text: 'text-accent-blue', border: 'border-accent-blue/20' }
}

function CourseSuggestions({ courseSuggestions }) {
  const [expanded, setExpanded] = useState(true)
  if (!courseSuggestions || !courseSuggestions.courses?.length) return null

  const { topic, courses, searchLinks } = courseSuggestions

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25, duration: 0.4 }}
      className="mt-6 card overflow-hidden border border-accent-violet/20"
    >
      {/* Header */}
      <button
        onClick={() => setExpanded(p => !p)}
        className="w-full flex items-center justify-between p-5 hover:bg-dark-700/40 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center flex-shrink-0">
            <RiGraduationCapLine className="text-white text-lg" />
          </div>
          <div className="text-left">
            <p className="text-base font-bold text-white">Recommended Real Courses for This Topic</p>
            <p className="text-xs text-accent-cyan">{topic}</p>
          </div>
        </div>
        <RiArrowDownSLine className={`text-xl text-dark-400 transition-transform flex-shrink-0 ${expanded ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5">
              <p className="text-xs text-dark-300 mb-4">
                📚 This question belongs to <span className="text-accent-cyan font-semibold">{topic}</span>. Explore these verified courses to master the concepts:
              </p>
              <div className="grid md:grid-cols-3 gap-3">
                {courses.map((course, i) => {
                  const style = getPlatformStyle(course.platform)
                  return (
                    <motion.a
                      key={i}
                      href={course.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex flex-col justify-between p-4 rounded-xl bg-dark-700/50 border border-dark-600/50 hover:border-accent-violet/40 hover:bg-dark-700 transition-all group"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <p className="text-sm font-semibold text-white group-hover:text-accent-cyan transition-colors leading-snug flex-1">
                            {course.title}
                          </p>
                          <RiExternalLinkLine className="text-dark-500 group-hover:text-accent-cyan transition-colors flex-shrink-0 mt-0.5" />
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border mb-2.5 ${style.bg} ${style.text} ${style.border}`}>
                          <RiPlayCircleLine className="text-xs" />
                          {course.platform}
                        </span>
                        <p className="text-xs text-dark-300 leading-relaxed">{course.summary}</p>
                      </div>
                      <span className="mt-3 text-[11px] font-medium text-accent-cyan group-hover:underline inline-flex items-center gap-1">
                        Open course <RiExternalLinkLine className="text-xs" />
                      </span>
                    </motion.a>
                  )
                })}
              </div>
              {searchLinks?.length > 0 && (
                <div className="mt-4 pt-3 border-t border-dark-700/70 flex flex-wrap items-center justify-between gap-2 text-xs text-dark-400">
                  <span>Want more options on this topic?</span>
                  <div className="flex items-center gap-3">
                    {searchLinks.map((link) => (
                      <a
                        key={link.platform}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent-cyan hover:underline inline-flex items-center gap-1"
                      >
                        Search {link.platform} <RiExternalLinkLine className="text-xs" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function StepCard({ step, index, isActive, onToggle, onAskDoubt, doubts, doubtLoading }) {
  const [doubtText, setDoubtText] = useState('')
  const [showDoubts, setShowDoubts] = useState(false)

  const handleAskDoubt = () => {
    if (!doubtText.trim()) return
    onAskDoubt(index, doubtText)
    setDoubtText('')
    setShowDoubts(true)
  }

  const handleSimplify = () => {
    onAskDoubt(index, 'Please simplify this step using easier language and a short example.')
    setShowDoubts(true)
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.15, duration: 0.4 }}
      className={`step-card ${isActive ? 'active' : ''}`}
    >
      <div className="flex items-center justify-between cursor-pointer" onClick={onToggle}>
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${isActive ? 'gradient-bg text-white' : 'bg-dark-700 text-dark-300'}`}>
            {step.number}
          </div>
          <h4 className="font-semibold">{step.title}</h4>
        </div>
        <RiArrowDownSLine className={`text-xl text-dark-400 transition-transform ${isActive ? 'rotate-180' : ''}`} />
      </div>

      <AnimatePresence>
        {isActive && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="mt-4 markdown-content">
              <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                {step.content}
              </ReactMarkdown>
              {step.formula && (
                <div className="mt-3 p-3 rounded-xl bg-dark-700/50 border border-dark-600 font-mono text-sm text-accent-cyan">
                  📐 {step.formula}
                </div>
              )}
            </div>

            {/* Ask WHY button */}
            <div className="mt-4 flex items-center gap-2">
              <button
                onClick={() => setShowDoubts(!showDoubts)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-accent-violet/10 text-accent-violet border border-accent-violet/20 hover:bg-accent-violet/20 transition-all"
              >
                <RiQuestionLine /> Ask WHY
              </button>
              <button
                onClick={handleSimplify}
                disabled={doubtLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/20 hover:bg-accent-cyan/20 transition-all disabled:opacity-50"
              >
                <RiLightbulbLine /> Simplify
              </button>
            </div>

            {/* Doubt Section */}
            <AnimatePresence>
              {showDoubts && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-4 space-y-3"
                >
                  {doubts?.map((d, di) => (
                    <div key={di} className="p-3 rounded-xl bg-dark-700/30 border border-dark-600/50">
                      <p className="text-sm text-accent-violet font-medium mb-1">Q: {d.question}</p>
                      <div className="text-sm text-dark-200 markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                          {d.answer}
                        </ReactMarkdown>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={doubtText}
                      onChange={(e) => setDoubtText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAskDoubt()}
                      placeholder="Why did we use this approach?"
                      className="input-field text-sm !py-2"
                    />
                    <button
                      onClick={handleAskDoubt}
                      disabled={doubtLoading}
                      className="btn-primary !py-2 !px-4 flex items-center gap-1 text-sm whitespace-nowrap"
                    >
                      {doubtLoading ? <RiLoader4Line className="animate-spin" /> : <RiSendPlaneFill />}
                      Ask
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function SolvePage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const {
    inputText, setInputText, inputImage, setInputImage, isLoading, question, subject,
    steps, currentStep, setCurrentStep, ragReferences, courseSuggestions, conciseMode, toggleConciseMode,
    submitQuestion, askDoubt, doubts, doubtLoading, reset
  } = useSolveStore()

  const [expandedSteps, setExpandedSteps] = useState({})
  const [showVoiceTutor, setShowVoiceTutor] = useState(false)

  useEffect(() => {
    const q = searchParams.get('q')
    if (q) { setInputText(q) }
  }, [searchParams, setInputText])

  useEffect(() => {
    if (steps.length > 0) {
      setExpandedSteps({ 0: true })
    }
  }, [steps])

  const onDrop = useCallback((files) => {
    if (files[0]) {
      const reader = new FileReader()
      reader.onload = () => setInputImage(reader.result)
      reader.readAsDataURL(files[0])
    }
  }, [setInputImage])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'image/*': [] }, maxFiles: 1 })

  const handleSolve = () => {
    if (!inputText.trim() && !inputImage) return
    submitQuestion(inputText, inputImage)
  }

  const toggleStep = (index) => {
    setExpandedSteps(prev => ({ ...prev, [index]: !prev[index] }))
    setCurrentStep(index)
  }

  const subjectInfo = subject ? subjectConfig[subject] : null

  return (
    <div className="min-h-screen bg-dark-900 pt-20 pb-12 px-6">
      <div className="max-w-6xl mx-auto relative">
      
        <AnimatePresence>
          {showVoiceTutor && (
            <VoiceTutor 
              initialText={`Let's review the solution for ${subject || 'your question'}. What do you need help with?`} 
              questionDetails={question}
              solutionSteps={steps}
              onClose={() => setShowVoiceTutor(false)} 
            />
          )}
        </AnimatePresence>

        {/* Input Section */}
        {!steps.length && !isLoading && (
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-2">
                <span className="gradient-text">Solve</span> Any Question
              </h1>
              <p className="text-dark-300">Upload an image, type your question, or paste LaTeX</p>
            </div>

            {/* Upload Zone */}
            <div {...getRootProps()} className={`card p-8 text-center cursor-pointer mb-4 transition-all ${isDragActive ? 'border-accent-blue/50 bg-accent-blue/5' : ''}`}>
              <input {...getInputProps()} />
              {inputImage ? (
                <div className="relative inline-block">
                  <img src={inputImage} alt="Uploaded" className="max-h-48 rounded-xl mx-auto" />
                  <button onClick={(e) => { e.stopPropagation(); setInputImage(null) }} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-accent-rose flex items-center justify-center">
                    <RiCloseLine className="text-white text-sm" />
                  </button>
                </div>
              ) : (
                <>
                  <HiOutlinePhotograph className="text-4xl text-dark-400 mx-auto mb-3" />
                  <p className="text-dark-300 text-sm">Drag & drop an image, or click to upload</p>
                  <p className="text-dark-500 text-xs mt-1">Supports handwritten & printed questions</p>
                </>
              )}
            </div>

            {/* Text Input */}
            <div className="relative mb-4">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSolve() }}}
                placeholder="Type your question here... (Supports LaTeX: $x^2 + y^2 = r^2$)"
                className="input-field !rounded-2xl min-h-[120px] resize-none pr-14"
                rows={4}
              />
              <button
                onClick={handleSolve}
                disabled={!inputText.trim() && !inputImage}
                className="absolute bottom-4 right-4 w-10 h-10 rounded-xl gradient-bg flex items-center justify-center text-white disabled:opacity-30 hover:scale-105 transition-transform"
              >
                <RiSendPlaneFill />
              </button>
            </div>

            {/* Concise Mode Toggle */}
            <div className="flex items-center justify-center gap-3">
               <button
                onClick={toggleConciseMode}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${conciseMode ? 'gradient-bg text-white glow-blue' : 'bg-dark-700 text-dark-300 hover:text-white'}`}
              >
                <RiMagicLine /> Concise Mode {conciseMode ? '(ON)' : '(OFF)'}
              </button>
              <span className="text-[11px] text-dark-500">Shorter explanations</span>
            </div>
          </motion.div>
        )}

        {/* Loading State */}
        {isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto text-center py-20">
            <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center mx-auto mb-6 animate-pulse-glow">
              <RiFlashlightLine className="text-white text-2xl animate-spin" />
            </div>
            <h2 className="text-xl font-bold mb-2">AI is solving your question...</h2>
            <p className="text-dark-400">Detecting subject • Generating step-by-step solution</p>
          </motion.div>
        )}

        {/* Solution Section */}
        {steps.length > 0 && !isLoading && (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Steps Column */}
            <div className="lg:col-span-2">
              <motion.div initial="hidden" animate="visible" variants={fadeUp}>
                {/* Question Header */}
                <div className="card p-6 mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {subjectInfo && <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${subjectInfo.badge}`}>{subjectInfo.label}</span>}
                      {conciseMode && <span className="px-3 py-1 rounded-lg text-xs font-bold bg-accent-amber/15 text-accent-amber border border-accent-amber/30">⚡ Concise Mode</span>}
                    </div>
                    <button 
                      onClick={() => setShowVoiceTutor(true)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-accent-blue/10 hover:bg-accent-blue/20 text-accent-cyan border border-accent-blue/30 rounded-lg transition-colors text-xs font-bold"
                    >
                      <RiMicLine /> Talk to Tutor
                    </button>
                  </div>
                  <p className="text-dark-100 leading-relaxed">{question}</p>
                </div>

                {/* Steps */}
                <div className="space-y-3">
                  {steps.map((step, i) => (
                    <StepCard
                      key={i}
                      step={step}
                      index={i}
                      isActive={expandedSteps[i]}
                      onToggle={() => toggleStep(i)}
                      onAskDoubt={askDoubt}
                      doubts={doubts[i]}
                      doubtLoading={doubtLoading}
                    />
                  ))}
                </div>

                {/* Course Suggestions below the answer */}
                <CourseSuggestions courseSuggestions={courseSuggestions} />
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 card p-5 border border-accent-cyan/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="font-bold text-white">Ready to test your understanding?</p>
                    <p className="text-sm text-dark-300 mt-1">Take a timed, camera and microphone verified MCQ assessment generated from this question.</p>
                  </div>
                  <button onClick={() => navigate(`/exam?question=${encodeURIComponent(question || inputText)}&subject=${encodeURIComponent(subject || 'math')}&topic=${encodeURIComponent(courseSuggestions?.topic || '')}`)} className="btn-primary whitespace-nowrap flex items-center justify-center gap-2">
                    <RiFlashlightLine /> Start proctored assessment
                  </button>
                </motion.div>

                <button onClick={reset} className="btn-secondary mt-6 flex items-center gap-2">
                  Solve Another Question
                </button>
              </motion.div>
            </div>

            {/* Sidebar - RAG References & Tools */}
            <div>
              <motion.div initial="hidden" animate="visible" variants={fadeUp} className="card p-6 sticky top-24">
                <div className="flex items-center gap-2 mb-4">
                  <RiBookOpenLine className="text-accent-cyan" />
                  <h3 className="font-bold">Textbook References</h3>
                </div>
                {ragReferences.length > 0 ? (
                  <div className="space-y-3">
                    {ragReferences.map((ref, i) => (
                      <div key={i} className="p-3 rounded-xl bg-dark-700/50 border border-dark-600/50">
                        <p className="text-xs font-bold text-accent-cyan mb-1">{ref.source}</p>
                        <p className="text-xs text-dark-300 mb-1">{ref.chapter}</p>
                        <p className="text-sm text-dark-200 italic">"{ref.snippet}"</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-dark-400">No references found. Upload PDFs in Settings to enable RAG.</p>
                )}

                <div className="mt-6 p-4 rounded-xl gradient-bg-subtle border border-accent-blue/20">
                  <div className="flex items-center gap-2 mb-2"><RiCheckLine className="text-accent-emerald" /><span className="text-sm font-bold">Verified Solution</span></div>
                  <p className="text-xs text-dark-300">This solution follows standard textbook methodology and is optimized for exam accuracy.</p>
                </div>
                
                {/* Manim Video generator panel */}
                <VideoGenerator concept={question} />

              </motion.div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

