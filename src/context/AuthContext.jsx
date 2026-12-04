import { createContext, useContext, useEffect, useState } from 'react'
import { collection, documentId, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'

const STORAGE_KEY = 'authSession'
const AuthContext = createContext(null)

function getSavedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getSavedSession()))

  useEffect(() => {
    const saved = getSavedSession()
    if (!saved?.id || !saved?.pattern) {
      setCheckingSession(false)
      return
    }

    const q = query(
      collection(db, 'users'),
      where(documentId(), '==', saved.id),
      where('pattern', '==', saved.pattern),
    )

    getDocs(q)
      .then((snapshot) => {
        if (!snapshot.empty) {
          const docSnap = snapshot.docs[0]
          // Зберігаємо у глобальному стані лише безпечні дані користувача (без pattern)
          setCurrentUser({
            id: docSnap.id,
            name: docSnap.data().name,
            photoUrl: docSnap.data().photoUrl || '',
          })
        } else {
          localStorage.removeItem(STORAGE_KEY)
        }
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY)
      })
      .finally(() => {
        setCheckingSession(false)
      })
  }, [])

  const login = (user, patternString) => {
    setCurrentUser({
      id: user.id,
      name: user.name,
      photoUrl: user.photoUrl || '',
    })
    if (patternString) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ id: user.id, pattern: patternString }),
      )
    }
  }

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY)
    setCurrentUser(null)
  }

  const updateCurrentUser = (updates) => {
    setCurrentUser((prev) =>
      prev
        ? {
            ...prev,
            ...(updates.name !== undefined ? { name: updates.name } : {}),
            ...(updates.photoUrl !== undefined ? { photoUrl: updates.photoUrl } : {}),
          }
        : prev,
    )
    if (updates.pattern) {
      const saved = getSavedSession()
      if (saved?.id) {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ id: saved.id, pattern: updates.pattern }),
        )
      }
    }
  }

  return (
    <AuthContext.Provider
      value={{ currentUser, checkingSession, login, logout, updateCurrentUser }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
