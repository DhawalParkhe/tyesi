import { initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
} from 'firebase/auth'

if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  window.location.replace(`http://localhost:${window.location.port}${window.location.pathname}${window.location.search}${window.location.hash}`)
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBMX7Hn6n3Rqf_uxc-HTc7IvmqYSJUbCqw',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'vibeask-1c689.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'vibeask-1c689',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'vibeask-1c689.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '617854189651',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:617854189651:web:381f254b3fdf4fc4dfc6a6',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-32T3GRNDJX',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Firebase persistence setup note:', err?.message)
})

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

export { signInWithPopup, signInWithRedirect, getRedirectResult, signOut }
