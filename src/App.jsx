import { useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { LogIn, LogOut, Sparkles } from 'lucide-react'
import { useAuth } from './context/AuthContext'
import { useUpdateUserProfile } from './hooks/useTierListQueries'
import AuthorizationPage from './AuthorizationPage'
import PatternLock from './PatternLock'
import HomePage from './pages/HomePage'
import CategoryPage from './pages/CategoryPage'
import TierListViewPage from './pages/TierListViewPage'

export default function App() {
  const { currentUser, checkingSession, login, logout, updateCurrentUser } = useAuth()
  const updateProfileMutation = useUpdateUserProfile()

  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [profileName, setProfileName] = useState('')
  const [profilePhoto, setProfilePhoto] = useState('')
  const [profilePattern, setProfilePattern] = useState([])
  const [profileError, setProfileError] = useState('')

  const openProfileModal = () => {
    if (!currentUser) return
    setProfileName(currentUser.name || '')
    setProfilePhoto(currentUser.photoUrl || '')
    setProfilePattern([])
    setProfileError('')
    setShowProfileModal(true)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!currentUser || !profileName.trim()) return
    if (profilePattern.length > 0 && profilePattern.length < 1) {
      setProfileError('Новий графічний пароль має містити щонайменше 1 точку')
      return
    }
    const updates = {
      name: profileName.trim(),
      photoUrl: profilePhoto.trim(),
    }
    if (profilePattern.length > 0) {
      updates.pattern = profilePattern.join('-')
    }
    await updateProfileMutation.mutateAsync({ userId: currentUser.id, updates })
    updateCurrentUser(updates)
    setShowProfileModal(false)
  }

  const handleAuthorized = (user) => {
    login(user, user.pattern)
    setShowAuthModal(false)
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        Завантаження...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <span>TierList Hub</span>
          </Link>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={openProfileModal}
                  title="Редагувати профіль"
                  className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 py-1 pr-3 pl-1.5 transition hover:border-amber-500/60 hover:bg-zinc-800"
                >
                  {currentUser.photoUrl ? (
                    <img
                      src={currentUser.photoUrl}
                      alt={currentUser.name}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-zinc-950">
                      {currentUser.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="text-sm font-medium text-zinc-200">{currentUser.name}</span>
                </button>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
                  title="Вийти"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Вийти</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-1.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
              >
                <LogIn className="h-4 w-4" />
                Увійти
              </button>
            )}
          </div>
        </div>
      </header>

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                currentUser={currentUser}
                onOpenAuth={() => setShowAuthModal(true)}
              />
            }
          />
          <Route
            path="/category/:categoryId"
            element={
              <CategoryPage
                currentUser={currentUser}
                onOpenAuth={() => setShowAuthModal(true)}
              />
            }
          />
          <Route
            path="/category/:categoryId/list/:tierListId"
            element={<TierListViewPage currentUser={currentUser} />}
          />
        </Routes>
      </main>

      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-3 right-3 rounded-lg px-2.5 py-1 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              ✕
            </button>
            <AuthorizationPage onAuthorized={handleAuthorized} />
          </div>
        </div>
      )}

      {showProfileModal && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Редагувати профіль</h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="rounded-lg px-2 py-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Ім'я</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">URL фото</label>
                <input
                  type="url"
                  value={profilePhoto}
                  onChange={(e) => setProfilePhoto(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Новий графічний пароль (необов'язково)
                </label>
                <div className="flex justify-center rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                  <div className="h-56 w-56">
                    <PatternLock value={profilePattern} onChange={setProfilePattern} />
                  </div>
                </div>
              </div>
              {profileError && <p className="text-xs text-red-400">{profileError}</p>}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="rounded-xl px-4 py-2 text-sm text-zinc-400 hover:bg-zinc-800"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={updateProfileMutation.isPending}
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
              >
                {updateProfileMutation.isPending ? 'Збереження...' : 'Зберегти'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
