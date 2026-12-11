import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useAuthStore, usePersonalizationStore } from '../store/useStore'
import {
  RiFlashlightLine,
  RiFireLine,
  RiFocus3Line,
  RiArrowRightLine,
  RiBookOpenLine,
  RiTimeLine,
  RiTrophyLine,
  RiBarChartBoxLine,
  RiShareLine,
  RiEditLine,
  RiCheckLine,
  RiHistoryLine,
} from 'react-icons/ri'
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] } }),
}

const subjectColors = {
  physics: '#6366f1',
  chemistry: '#10b981',
  math: '#f59e0b',
  biology: '#ec4899',
  computerScience: '#22d3ee',
}

const subjectLabels = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  math: 'Math',
  biology: 'Biology',
  computerScience: 'CS',
}

export default function Dashboard() {
  const { user, syncError } = useAuthStore()
  const {
    stats,
    weakTopics,
    suggestedQuestions,
    recentQuestions,
    masteredConcepts,
    level,
    profileLoaded,
    hydrateProfile,
    updateProfile,
  } = usePersonalizationStore()

  const [editingGoal, setEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState(stats.weeklyGoal || 20)
  const [savingGoal, setSavingGoal] = useState(false)

  useEffect(() => {
    if (user?.id && !profileLoaded) {
      hydrateProfile(user.id)
    }
  }, [user?.id, profileLoaded, hydrateProfile])

  useEffect(() => {
    setGoalInput(stats.weeklyGoal || 20)
  }, [stats.weeklyGoal])

  const handleSaveGoal = async () => {
    const parsed = Math.max(1, Math.min(200, Math.round(Number(goalInput) || 20)))
    setSavingGoal(true)
    try {
      await updateProfile(user?.id, { weeklyGoal: parsed })
      setEditingGoal(false)
    } catch {
      // handled gracefully
    } finally {
      setSavingGoal(false)
    }
  }

  const subjectData = Object.entries(stats.solvedBySubject || {})
    .filter(([key]) => subjectLabels[key])
    .map(([key, value]) => ({
      name: subjectLabels[key],
      solved: Number(value) || 0,
      fill: subjectColors[key] || '#6366f1',
    }))

  const weeklyData = (stats.recentAccuracy || [0, 0, 0, 0, 0, 0, 0]).map((acc, i) => ({
    day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
    accuracy: acc,
  }))

  const levelColors = { beginner: 'text-accent-emerald', developing: 'text-accent-amber', advanced: 'text-accent-violet' }
  const tooltipStyle = { background: '#12121a', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '12px', fontSize: '13px', color: '#e2e8f0' }
  const goalPct = Math.min(100, Math.round(((stats.weeklyProgress || 0) / Math.max(1, stats.weeklyGoal || 20)) * 100))

  return (
    <div className="min-h-screen bg-dark-900 pt-20 pb-12 px-6">
      <div className="max-w-7xl mx-auto">
        <motion.div initial="hidden" animate="visible" variants={fadeUp} className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user?.name || 'Learner'}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-2xl object-cover border border-accent-blue/30 shadow-lg"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl gradient-bg flex items-center justify-center text-white text-xl font-bold shadow-lg">
                {user?.name?.charAt(0)?.toUpperCase() || 'L'}
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold mb-0.5">
                Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0] || 'Student'}</span> 👋
              </h1>
              <p className="text-dark-300 text-sm">
                Level: <span className={`font-semibold capitalize ${levelColors[level] || 'text-accent-emerald'}`}>{level}</span>
                {user?.email ? ` • ${user.email}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/knowledge" className="btn-secondary !py-2.5 !px-4 text-sm flex items-center gap-2">
              <RiShareLine className="text-accent-cyan" /> Knowledge Graph ({masteredConcepts.length} mastered)
            </Link>
          </div>
        </motion.div>

        {syncError && (
          <div className="mb-6 px-4 py-2.5 rounded-xl bg-accent-amber/10 border border-accent-amber/20 text-accent-amber text-xs">
            {syncError}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { icon: RiBookOpenLine, label: 'Total Solved', value: stats.totalSolved, color: 'text-accent-blue' },
            { icon: RiFocus3Line, label: 'Accuracy', value: `${stats.accuracy}%`, color: 'text-accent-emerald' },
            { icon: RiFireLine, label: 'Day Streak', value: `${stats.streak}d`, color: 'text-accent-amber' },
            { icon: RiTimeLine, label: 'Today', value: `${stats.todaysSolved} solved`, color: 'text-accent-cyan' },
          ].map((s, i) => (
            <motion.div key={s.label} variants={fadeUp} custom={i} initial="hidden" animate="visible" className="card p-5">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl gradient-bg-subtle flex items-center justify-center ${s.color}`}>
                  <s.icon className="text-xl" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{s.value}</div>
                  <div className="text-xs text-dark-400">{s.label}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <motion.div variants={fadeUp} custom={4} initial="hidden" animate="visible" className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold">Weekly Accuracy</h3>
                <span className="text-xs text-dark-400">
                  {stats.totalSolved > 0 ? 'Live 7-day trend' : 'Solve a question to begin tracking'}
                </span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="aG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a2e" />
                  <XAxis dataKey="day" stroke="#5a5a8f" fontSize={12} />
                  <YAxis stroke="#5a5a8f" fontSize={12} domain={[0, 100]} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="accuracy" stroke="#6366f1" strokeWidth={2.5} fill="url(#aG)" />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>

            <motion.div variants={fadeUp} custom={5} initial="hidden" animate="visible" className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold">Questions by Subject</h3>
                <span className="text-xs text-dark-400">Synced with your profile</span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={subjectData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a2e" />
                  <XAxis dataKey="name" stroke="#5a5a8f" fontSize={12} />
                  <YAxis stroke="#5a5a8f" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="solved" radius={[8, 8, 0, 0]}>
                    {subjectData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            <motion.div variants={fadeUp} custom={6} initial="hidden" animate="visible" className="grid sm:grid-cols-2 gap-4">
              <Link to="/solve" className="block">
                <div className="card p-6 bg-gradient-to-r from-accent-blue/10 to-accent-violet/10 border-accent-blue/20 hover:border-accent-blue/40 cursor-pointer group h-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl gradient-bg flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                        <RiFlashlightLine className="text-white text-xl" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold">Solve a Question</h3>
                        <p className="text-dark-300 text-sm">Upload an image or type your question</p>
                      </div>
                    </div>
                    <RiArrowRightLine className="text-2xl text-accent-blue group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>

              <Link to="/knowledge" className="block">
                <div className="card p-6 bg-gradient-to-r from-accent-cyan/10 to-accent-emerald/10 border-accent-cyan/20 hover:border-accent-cyan/40 cursor-pointer group h-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-accent-cyan to-accent-emerald flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                        <RiShareLine className="text-white text-xl" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold">Explore Knowledge Graph</h3>
                        <p className="text-dark-300 text-sm">{masteredConcepts.length} concepts mastered • Map paths</p>
                      </div>
                    </div>
                    <RiArrowRightLine className="text-2xl text-accent-cyan group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            </motion.div>

            {recentQuestions.length > 0 && (
              <motion.div variants={fadeUp} custom={7} initial="hidden" animate="visible" className="card p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <RiHistoryLine className="text-accent-cyan" />
                    <h3 className="text-lg font-bold">Recent Activity</h3>
                  </div>
                  <span className="text-xs text-dark-400">Saved to your account</span>
                </div>
                <div className="space-y-2.5">
                  {recentQuestions.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      to={`/solve?q=${encodeURIComponent(item.text)}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-dark-700/40 hover:bg-dark-700 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-dark-100 truncate">{item.text}</p>
                        <p className="text-xs text-dark-400 mt-0.5 capitalize">
                          {item.subject} • {item.topic} {item.score ? `• Score ${item.score}` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-md font-medium flex-shrink-0 ${
                          item.correct ? 'bg-accent-emerald/15 text-accent-emerald' : 'bg-accent-amber/15 text-accent-amber'
                        }`}
                      >
                        {item.type === 'exam' ? 'Exam' : item.type === 'doubt' ? 'Doubt' : 'Solved'}
                      </span>
                    </Link>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          <div className="space-y-6">
            <motion.div variants={fadeUp} custom={4} initial="hidden" animate="visible" className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">Weekly Goal</h3>
                {!editingGoal ? (
                  <button
                    type="button"
                    onClick={() => setEditingGoal(true)}
                    className="flex items-center gap-1.5 text-sm text-accent-cyan hover:underline"
                    title="Edit weekly goal"
                  >
                    <span>{stats.weeklyProgress}/{stats.weeklyGoal}</span>
                    <RiEditLine className="text-xs" />
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      max="200"
                      value={goalInput}
                      onChange={(e) => setGoalInput(e.target.value)}
                      className="w-16 px-2 py-1 text-xs rounded-lg bg-dark-700 border border-accent-blue/40 text-white"
                    />
                    <button
                      type="button"
                      disabled={savingGoal}
                      onClick={handleSaveGoal}
                      className="p-1.5 rounded-lg bg-accent-emerald/20 text-accent-emerald hover:bg-accent-emerald/30"
                      title="Save goal"
                    >
                      <RiCheckLine className="text-sm" />
                    </button>
                  </div>
                )}
              </div>
              <div className="w-full h-3 rounded-full bg-dark-700 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${goalPct}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full gradient-bg"
                />
              </div>
              <p className="text-dark-400 text-xs mt-2">
                {stats.weeklyProgress >= stats.weeklyGoal
                  ? 'Weekly goal achieved! Keep your streak going.'
                  : `${stats.weeklyGoal - stats.weeklyProgress} more to reach your goal!`}
              </p>
            </motion.div>

            <motion.div variants={fadeUp} custom={5} initial="hidden" animate="visible" className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">Weak Areas</h3>
                <RiBarChartBoxLine className="text-dark-400" />
              </div>
              {weakTopics.length > 0 ? (
                <div className="space-y-3">
                  {weakTopics.slice(0, 4).map((t) => (
                    <div key={`${t.subject}-${t.topic}`} className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: subjectColors[t.subject] || '#6366f1' }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-1 gap-2">
                          <span className="text-sm font-medium truncate">{t.topic}</span>
                          <span className="text-xs text-dark-400 flex-shrink-0">{Math.round((t.errorRate || 0) * 100)}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-dark-700 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.round((t.errorRate || 0) * 100)}%`,
                              backgroundColor: t.errorRate > 0.5 ? '#f43f5e' : t.errorRate > 0.3 ? '#f59e0b' : '#10b981',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  <Link
                    to={`/knowledge?focus=${encodeURIComponent(weakTopics[0].topic)}`}
                    className="mt-2 text-xs text-accent-cyan hover:underline inline-flex items-center gap-1"
                  >
                    Map "{weakTopics[0].topic}" in Knowledge Graph <RiArrowRightLine />
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-dark-400">
                  No weak areas flagged yet. Solve problems or take an assessment to uncover topics to reinforce.
                </p>
              )}
            </motion.div>

            <motion.div variants={fadeUp} custom={6} initial="hidden" animate="visible" className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">Practice These</h3>
                <RiTrophyLine className="text-accent-amber" />
              </div>
              <div className="space-y-3">
                {suggestedQuestions.slice(0, 3).map((q) => (
                  <Link
                    key={q.id}
                    to={`/solve?q=${encodeURIComponent(q.text)}`}
                    className="block p-3 rounded-xl bg-dark-700/50 hover:bg-dark-700 transition-colors group"
                  >
                    <div className="flex items-start gap-2">
                      <div className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase mt-0.5 badge-${q.subject === 'computerScience' ? 'computer-science' : q.subject}`}>
                        {q.subject.slice(0, 3)}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-dark-200 group-hover:text-white transition-colors line-clamp-2">{q.text}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-dark-400">{q.chapter}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded ${
                              q.difficulty === 'easy'
                                ? 'bg-accent-emerald/10 text-accent-emerald'
                                : q.difficulty === 'medium'
                                ? 'bg-accent-amber/10 text-accent-amber'
                                : 'bg-accent-rose/10 text-accent-rose'
                            }`}
                          >
                            {q.difficulty}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              <Link to="/questions" className="mt-4 text-sm text-accent-blue hover:underline flex items-center gap-1 justify-center">
                View all <RiArrowRightLine />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
