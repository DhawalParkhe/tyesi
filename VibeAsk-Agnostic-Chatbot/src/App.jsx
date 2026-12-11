import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/useStore'
import Navbar from './components/Navbar'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import SolvePage from './pages/SolvePage'
import QuestionBankPage from './pages/QuestionBankPage'
import SettingsPage from './pages/SettingsPage'
import KnowledgeGraphPage from './pages/KnowledgeGraphPage'
import ExamPage from './pages/ExamPage'

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuthStore()
  if (loading) return <div className="min-h-screen bg-dark-900 flex items-center justify-center text-dark-300">Restoring your session…</div>
  return isAuthenticated ? children : <Navigate to="/auth" replace />
}

export default function App() {
  const { isAuthenticated, loading } = useAuthStore()

  if (loading) {
    return <div className="min-h-screen bg-dark-900 flex items-center justify-center text-dark-300">Loading EduGraph…</div>
  }

  return (
    <div className="min-h-screen bg-dark-900">
      {isAuthenticated && <Navbar />}
      <Routes>
        <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
        <Route path="/auth" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/solve" element={<ProtectedRoute><SolvePage /></ProtectedRoute>} />
        <Route path="/questions" element={<ProtectedRoute><QuestionBankPage /></ProtectedRoute>} />
        <Route path="/knowledge" element={<ProtectedRoute><KnowledgeGraphPage /></ProtectedRoute>} />
        <Route path="/exam" element={<ProtectedRoute><ExamPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      </Routes>
    </div>
  )
}
