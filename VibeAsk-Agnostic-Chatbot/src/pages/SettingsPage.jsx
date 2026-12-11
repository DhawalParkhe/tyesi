import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore, usePersonalizationStore } from '../store/useStore'
import {
  RiUserLine,
  RiShieldCheckLine,
  RiPaletteLine,
  RiNotification3Line,
  RiSaveLine,
  RiUploadCloud2Line,
  RiFileTextLine,
  RiCheckLine,
} from 'react-icons/ri'

export default function SettingsPage() {
  const { user, tier } = useAuthStore()
  const { learningStyle: savedStyle, notifications: savedNotif, stats, updateProfile, isSaving } = usePersonalizationStore()

  const [name, setName] = useState(user?.name || '')
  const [learningStyle, setLearningStyle] = useState(savedStyle || user?.learningStyle || 'stepwise')
  const [notifications, setNotifications] = useState(savedNotif ?? user?.notifications ?? true)
  const [weeklyGoal, setWeeklyGoal] = useState(stats.weeklyGoal || 20)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  // RAG document uploads
  const [documents, setDocuments] = useState([])
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [uploadMsg, setUploadMsg] = useState('')

  useEffect(() => {
    if (user?.name) setName(user.name)
    if (savedStyle) setLearningStyle(savedStyle)
    if (typeof savedNotif === 'boolean') setNotifications(savedNotif)
    if (stats?.weeklyGoal) setWeeklyGoal(stats.weeklyGoal)
  }, [user?.name, savedStyle, savedNotif, stats?.weeklyGoal])

  useEffect(() => {
    fetch('/api/rag/documents')
      .then((res) => (res.ok ? res.json() : { documents: [] }))
      .then((data) => setDocuments(data.documents || []))
      .catch(() => {})
  }, [])

  const handleSave = async () => {
    if (!user?.id) return
    setSaveError('')
    try {
      await updateProfile(user.id, {
        name: name.trim() || user.name,
        learningStyle,
        notifications,
        weeklyGoal: Math.max(1, Math.min(200, Math.round(Number(weeklyGoal) || 20))),
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setSaveError(err.message || 'Could not save changes to the database.')
    }
  }

  const handlePlanSwitch = async (nextTier) => {
    if (!user?.id) return
    try {
      await updateProfile(user.id, { tier: nextTier })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      setSaveError(err.message || 'Could not update plan.')
    }
  }

  const handlePdfUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploadingPdf(true)
    setUploadMsg('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/rag/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload failed')
      setUploadMsg(data.message || `Uploaded ${file.name}`)
      const listRes = await fetch('/api/rag/documents')
      if (listRes.ok) {
        const listData = await listRes.json()
        setDocuments(listData.documents || [])
      }
    } catch (err) {
      setUploadMsg(err.message || 'Could not upload PDF.')
    } finally {
      setUploadingPdf(false)
      event.target.value = ''
    }
  }

  const tierInfo = {
    free: { label: 'Free', color: 'text-dark-300', desc: 'Core AI solving & knowledge graph' },
    student: { label: 'Student', color: 'text-accent-cyan', desc: 'Full learning access & analytics' },
    pro: { label: 'Pro', color: 'text-accent-violet', desc: 'Advanced analytics + video explainers' },
    enterprise: { label: 'Enterprise', color: 'text-accent-amber', desc: 'Custom institutional solutions' },
  }

  return (
    <div className="min-h-screen bg-dark-900 pt-20 pb-12 px-6">
      <div className="max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold mb-2"><span className="gradient-text">Settings</span></h1>
          <p className="text-dark-300 mb-8">Manage your database-synced profile, study goals, and preferences</p>
        </motion.div>

        <div className="space-y-6">
          {/* Profile */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <RiUserLine className="text-accent-blue text-xl" />
              <h3 className="font-bold text-lg">Profile</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-dark-400 mb-1 block">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="text-sm text-dark-400 mb-1 block">Email</label>
                <input type="email" value={user?.email || ''} className="input-field opacity-70" disabled />
              </div>
              <div>
                <label className="text-sm text-dark-400 mb-1 block">Weekly Question Goal</label>
                <input
                  type="number"
                  min="1"
                  max="200"
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-sm text-dark-400 mb-1 block">Account ID</label>
                <input type="text" value={user?.id || ''} className="input-field opacity-60 font-mono text-xs" disabled />
              </div>
            </div>
          </motion.div>

          {/* Subscription */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <RiShieldCheckLine className="text-accent-emerald text-xl" />
              <h3 className="font-bold text-lg">Plan Tier</h3>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-dark-700/50 border border-dark-600">
              <div>
                <span className={`text-lg font-bold ${tierInfo[tier]?.color || 'text-white'}`}>
                  {tierInfo[tier]?.label || 'Free'} Plan
                </span>
                <p className="text-sm text-dark-400">{tierInfo[tier]?.desc}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {['free', 'student', 'pro'].map((plan) => (
                  <button
                    key={plan}
                    type="button"
                    onClick={() => handlePlanSwitch(plan)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                      tier === plan ? 'gradient-bg text-white' : 'bg-dark-700 text-dark-300 hover:text-white border border-dark-600'
                    }`}
                  >
                    {plan}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Learning Preferences */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <RiPaletteLine className="text-accent-violet text-xl" />
              <h3 className="font-bold text-lg">Learning Preferences</h3>
            </div>
            <div>
              <label className="text-sm text-dark-400 mb-3 block">Preferred explanation style</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { key: 'visual', label: '🖼️ Visual', desc: 'Diagrams & videos' },
                  { key: 'stepwise', label: '📝 Step-wise', desc: 'Detailed steps' },
                  { key: 'auditory', label: '🎧 Auditory', desc: 'Audio explanations' },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setLearningStyle(s.key)}
                    className={`p-4 rounded-xl text-left transition-all ${
                      learningStyle === s.key
                        ? 'gradient-bg-subtle border-accent-blue/40 border'
                        : 'bg-dark-700 border border-dark-600 hover:border-dark-500'
                    }`}
                  >
                    <div className="text-lg mb-1">{s.label}</div>
                    <div className="text-xs text-dark-400">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Textbook RAG Upload */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <RiUploadCloud2Line className="text-accent-cyan text-xl" />
                <div>
                  <h3 className="font-bold text-lg">Study Materials (RAG)</h3>
                  <p className="text-xs text-dark-400">Upload textbook PDFs for grounded solutions</p>
                </div>
              </div>
              <label className="btn-secondary !py-2 !px-4 text-xs cursor-pointer">
                {uploadingPdf ? 'Uploading...' : 'Upload PDF'}
                <input type="file" accept=".pdf,application/pdf" onChange={handlePdfUpload} className="hidden" disabled={uploadingPdf} />
              </label>
            </div>
            {uploadMsg && <p className="text-xs text-accent-cyan mb-3">{uploadMsg}</p>}
            {documents.length > 0 ? (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-3 rounded-xl bg-dark-700/40 text-sm">
                    <span className="flex items-center gap-2 text-dark-100">
                      <RiFileTextLine className="text-accent-cyan" /> {doc.name}
                    </span>
                    <span className="text-xs text-dark-400">{doc.chunks} chunks</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-dark-400">No PDFs uploaded yet.</p>
            )}
          </motion.div>

          {/* Notifications */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <RiNotification3Line className="text-accent-amber text-xl" />
                <div>
                  <h3 className="font-bold">Notifications</h3>
                  <p className="text-sm text-dark-400">Daily practice reminders</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotifications(!notifications)}
                className={`w-12 h-6 rounded-full transition-all relative ${notifications ? 'bg-accent-blue' : 'bg-dark-600'}`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${notifications ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </motion.div>

          {/* Save */}
          {saveError && <p className="text-sm text-accent-rose">{saveError}</p>}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="btn-primary flex items-center gap-2 disabled:opacity-60"
            >
              {saved ? <RiCheckLine /> : <RiSaveLine />}
              {isSaving ? 'Saving to database...' : saved ? 'Saved to database!' : 'Save Changes'}
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
