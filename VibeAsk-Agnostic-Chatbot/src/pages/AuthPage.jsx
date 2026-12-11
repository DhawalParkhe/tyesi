import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore } from '../store/useStore'
import { RiFlashlightLine, RiGoogleLine } from 'react-icons/ri'
import { auth, googleProvider, signInWithPopup, signInWithRedirect, getRedirectResult } from '../firebase'

export default function AuthPage() {
  const navigate = useNavigate()
  const { loginAsDemo, loginWithFirebase, isAuthenticated } = useAuthStore()
  const [error, setError] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    let active = true
    getRedirectResult(auth)
      .then(async (result) => {
        if (!active) return
        if (result?.user) {
          await loginWithFirebase(result.user)
          if (active) navigate('/dashboard', { replace: true })
        }
      })
      .catch((err) => {
        if (active) setError(getAuthErrorMessage(err))
      })
      .finally(() => {
        if (active) setIsSigningIn(false)
      })
    return () => { active = false }
  }, [loginWithFirebase, navigate])

  const handleGoogleLogin = async () => {
    setError('')
    setIsSigningIn(true)
    googleProvider.setCustomParameters({ prompt: 'select_account' })

    try {
      const result = await signInWithPopup(auth, googleProvider)
      if (result?.user) {
        await loginWithFirebase(result.user)
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      console.error('Google Auth Error:', err)
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider)
          return
        } catch (redirectErr) {
          setError(getAuthErrorMessage(redirectErr))
        }
      } else {
        setError(getAuthErrorMessage(err))
      }
      setIsSigningIn(false)
    }
  }

  const handleDemoLogin = async () => {
    setError('')
    await loginAsDemo()
    navigate('/dashboard', { replace: true })
  }

  const getAuthErrorMessage = (err) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'this domain'
    switch (err?.code) {
      case 'auth/unauthorized-domain':
        return `This domain (${origin}) is not authorized in Firebase. Add "${window.location.hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`
      case 'auth/popup-blocked':
        return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.'
      case 'auth/popup-closed-by-user':
      case 'auth/user-cancelled':
      case 'auth/cancelled-popup-request':
        return 'Google sign-in was cancelled before completion. Click Continue with Google to try again.'
      case 'auth/operation-not-allowed':
        return 'Google sign-in is disabled in Firebase. Enable Google under Authentication → Sign-in method.'
      case 'auth/network-request-failed':
        return 'A network error interrupted Google sign-in. Check your connection and try again.'
      default:
        return `Google sign-in failed: ${err?.message || 'Unknown authentication error'}`
    }
  }

  return (
    <div className="min-h-screen bg-dark-900 bg-grid flex items-center justify-center px-6 relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-accent-blue/8 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-accent-violet/8 rounded-full blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-10">
          <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center shadow-lg">
            <RiFlashlightLine className="text-white text-xl" />
          </div>
          <span className="text-2xl font-bold gradient-text">EduGraph</span>
        </div>

        {/* Auth Card */}
        <div className="glass rounded-2xl p-8 text-center bg-white/5 border border-white/10 backdrop-blur-md">
          <h2 className="text-3xl font-bold mb-3 text-white">
            Welcome to EduGraph
          </h2>
          <p className="text-dark-300 text-sm mb-10">
            Sign in with Google to access your personalized learning dashboard, synced progress, and adaptive knowledge graph.
          </p>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-left" role="alert">
              {error}
            </div>
          )}

          {/* Google Login */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSigningIn}
            className="w-full flex items-center justify-center gap-4 py-4 rounded-xl bg-white text-gray-900 border border-transparent font-semibold shadow-lg transition-all hover:bg-gray-100 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait"
          >
            <RiGoogleLine className="text-2xl text-blue-600" />
            {isSigningIn ? 'Connecting with Google...' : 'Continue with Google'}
          </button>

          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={isSigningIn}
            className="w-full mt-3 py-3 rounded-xl border border-white/15 text-white font-medium transition-colors hover:bg-white/10 disabled:opacity-60"
          >
            Explore with demo account
          </button>

          <p className="text-dark-400 text-xs mt-8">
            By continuing, you agree to EduGraph's Terms of Service and Privacy Policy.
          </p>
        </div>
      </motion.div>
    </div>
  )
}
