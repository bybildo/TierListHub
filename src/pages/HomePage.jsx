import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderPlus, Search, Layers } from 'lucide-react'
import { useCategories, useCreateCategory, useUsers } from '../hooks/useTierListQueries'

function formatCreatedAt(value) {
  if (!value) return ''
  let date = null
  if (typeof value?.toDate === 'function') {
    date = value.toDate()
  } else if (typeof value?.seconds === 'number') {
    date = new Date(value.seconds * 1000)
  } else {
    date = new Date(value)
  }
  if (!date || Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('uk-UA')
}

export default function HomePage({ currentUser, onOpenAuth }) {
  const navigate = useNavigate()
  const { data: categories = [], isLoading } = useCategories()
  const { data: users = [] } = useUsers()
  const createCategoryMutation = useCreateCategory()

  const [search, setSearch] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [name, setName] = useState('')
  const [imageUrl, setImageUrl] = useState('')

  const usersMap = useMemo(() => {
    const map = new Map()
    users.forEach((u) => map.set(u.id, u))
    return map
  }, [users])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    return [...categories]
      .sort((a, b) => {
        if (a.id === 'TkgYl0Rs30Z4TOsSrIuX') return -1
        if (b.id === 'TkgYl0Rs30Z4TOsSrIuX') return 1
        return 0
      })
      .filter((c) => c.name.toLowerCase().includes(q))
  }, [categories, search])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!name.trim() || !currentUser) return
    const created = await createCategoryMutation.mutateAsync({
      name,
      imageUrl,
      ownerId: currentUser.id,
    })
    setName('')
    setImageUrl('')
    setShowCreateModal(false)
    navigate(`/category/${created.id}`)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Категорії тір-лістів</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Обери тему, щоб переглянути тір-лісти інших користувачів або створити свій
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук категорії..."
              className="w-56 rounded-xl border border-zinc-800 bg-zinc-900 py-2 pr-3 pl-9 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          {currentUser ? (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
            >
              <FolderPlus className="h-4 w-4" />
              Створити категорію
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              Увійти, щоб створити
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-zinc-900" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
          <Layers className="mb-3 h-10 w-10 text-zinc-600" />
          <p className="text-base font-medium text-zinc-300">Категорій поки немає</p>
          <p className="mt-1 text-sm text-zinc-500">
            {currentUser ? 'Створи першу категорію!' : 'Увійди, щоб створити першу категорію.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => {
            const owner = usersMap.get(cat.ownerId)
            const formattedDate = formatCreatedAt(cat.createdAt)
            return (
              <button
                key={cat.id}
                onClick={() => navigate(`/category/${cat.id}`)}
                className="group overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70 text-left transition hover:border-amber-500/50 hover:bg-zinc-900"
              >
                <div className="aspect-video w-full overflow-hidden bg-zinc-800">
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-600">
                      <Layers className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h2 className="truncate text-lg font-semibold text-white group-hover:text-amber-400">
                    {cat.name}
                  </h2>
                  {(owner || formattedDate) && (
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-zinc-400">
                      <div className="flex min-w-0 items-center gap-2">
                        {owner && (
                          <>
                            {owner.photoUrl ? (
                              <img
                                src={owner.photoUrl}
                                alt={owner.name}
                                className="h-5 w-5 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-bold text-zinc-300">
                                {owner.name.charAt(0).toUpperCase()}
                              </span>
                            )}
                            <span className="truncate">Автор: {owner.name}</span>
                          </>
                        )}
                      </div>
                      {formattedDate && (
                        <span className="shrink-0 text-zinc-500">{formattedDate}</span>
                      )}
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-white">Нова категорія</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Назва</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Напр. Фільми 2025, Ігри, Аніме..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  URL обкладинки (необов'язково)
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl px-4 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={createCategoryMutation.isPending}
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
              >
                {createCategoryMutation.isPending ? 'Створення...' : 'Створити'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
