import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Edit3,
  Plus,
  Users,
  ListChecks,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react'
import {
  useCategories,
  useCategoryPins,
  useCategoryTierLists,
  useCreateTierList,
  useDeleteCategory,
  useUpdateCategory,
  useUsers,
} from '../hooks/useTierListQueries'
import TierListBoard from '../components/TierListBoard'

export default function CategoryPage({ currentUser, onOpenAuth }) {
  const { categoryId } = useParams()
  const navigate = useNavigate()

  const { data: categories = [], isLoading: loadingCats } = useCategories()
  const { data: users = [] } = useUsers()
  const { data: pins = [] } = useCategoryPins(categoryId)
  const { data: tierLists = [], isLoading: loadingLists } = useCategoryTierLists(categoryId)

  const updateCategoryMutation = useUpdateCategory()
  const deleteCategoryMutation = useDeleteCategory()
  const createTierListMutation = useCreateTierList(categoryId)

  const [selectedTierListId, setSelectedTierListId] = useState(null)

  const category = useMemo(
    () => categories.find((c) => c.id === categoryId) || null,
    [categories, categoryId],
  )

  const usersMap = useMemo(() => {
    const map = new Map()
    users.forEach((u) => map.set(u.id, u))
    return map
  }, [users])

  const isOwner = Boolean(currentUser && category && currentUser.id === category.ownerId)

  const myTierList = useMemo(
    () => (currentUser ? tierLists.find((tl) => tl.userId === currentUser.id) : null),
    [tierLists, currentUser],
  )

  const sortedTierLists = useMemo(() => {
    return [...tierLists].sort((a, b) => {
      if (a.userId === category?.ownerId) return -1
      if (b.userId === category?.ownerId) return 1
      return 0
    })
  }, [tierLists, category])

  const activeTierList = useMemo(() => {
    if (sortedTierLists.length === 0) return null

    if (selectedTierListId) {
      const found = sortedTierLists.find((tl) => tl.id === selectedTierListId)
      if (found) return found
    }

    return sortedTierLists[0]
  }, [sortedTierLists, selectedTierListId])

  // Modals state
  const [showEditCat, setShowEditCat] = useState(false)
  const [catName, setCatName] = useState('')
  const [catImage, setCatImage] = useState('')
  const [showEditorsModal, setShowEditorsModal] = useState(false)

  if (loadingCats) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="h-40 animate-pulse rounded-2xl bg-zinc-900" />
      </div>
    )
  }

  if (!category) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-lg text-zinc-300">Категорію не знайдено</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 rounded-xl bg-zinc-800 px-4 py-2 text-sm text-white hover:bg-zinc-700"
        >
          На головну
        </button>
      </div>
    )
  }

  const openEditCat = () => {
    setCatName(category.name)
    setCatImage(category.imageUrl || '')
    setShowEditCat(true)
  }

  const handleSaveCategory = async (e) => {
    e.preventDefault()
    if (!catName.trim()) return
    await updateCategoryMutation.mutateAsync({
      categoryId: category.id,
      updates: { name: catName.trim(), imageUrl: catImage.trim() },
    })
    setShowEditCat(false)
  }

  const toggleEditor = async (userId) => {
    const current = category.allowedEditors || []
    const next = current.includes(userId)
      ? current.filter((id) => id !== userId)
      : [...current, userId]
    await updateCategoryMutation.mutateAsync({
      categoryId: category.id,
      updates: { allowedEditors: next },
    })
  }

  const handleCreateTierList = async () => {
    const created = await createTierListMutation.mutateAsync({
      title: category.name,
      categoryId: category.id,
      userId: currentUser.id,
      unrankedPinIds: [],
    })
    navigate(`/category/${category.id}/list/${created.id}`)
  }

  const handleDeleteCategory = async () => {
    if (!window.confirm(`Видалити категорію «${category.name}»?`)) return
    await deleteCategoryMutation.mutateAsync(category.id)
    navigate('/')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <button
        onClick={() => navigate('/')}
        className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Усі категорії
      </button>

      {/* Category Header */}
      <div className="flex flex-col gap-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
            {category.imageUrl ? (
              <img
                src={category.imageUrl}
                alt={category.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-zinc-600">
                <ImageIcon className="h-8 w-8" />
              </div>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{category.name}</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Адмін: {usersMap.get(category.ownerId)?.name || 'Невідомо'} · Пінів: {pins.length}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <>
              <button
                onClick={handleDeleteCategory}
                disabled={deleteCategoryMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400 hover:bg-red-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                onClick={openEditCat}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
              >
                <Edit3 className="h-4 w-4" />
                Редагувати
              </button>
              <button
                onClick={() => setShowEditorsModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
              >
                <Users className="h-4 w-4" />
                Редактори ({category.allowedEditors?.length || 0})
              </button>
            </>
          )}

          {currentUser ? (
            myTierList ? (
              <button
                onClick={() => navigate(`/category/${category.id}/list/${myTierList.id}`)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
              >
                <ListChecks className="h-4 w-4" />
                Мій тір-ліст
              </button>
            ) : (
              <button
                onClick={handleCreateTierList}
                disabled={createTierListMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Створити мій тір-ліст
              </button>
            )
          ) : (
            <button
              onClick={onOpenAuth}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
            >
              Увійти, щоб створити тір-ліст
            </button>
          )}
        </div>
      </div>

      {/* Учасники та перегляд TierList (readOnly) */}
      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-zinc-400">
          Учасники ({tierLists.length})
        </h2>
        {loadingLists ? (
          <div className="h-16 animate-pulse rounded-xl bg-zinc-900" />
        ) : tierLists.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-500">
            У цій категорії ще немає тір-лістів. Будь першим!
          </p>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap gap-2">
              {sortedTierLists.map((tl) => {
                const author = usersMap.get(tl.userId)
                const isActive = activeTierList?.id === tl.id

                return (
                  <button
                    key={tl.id}
                    onClick={() => setSelectedTierListId(tl.id)}
                    className={`flex items-center gap-2.5 rounded-full border py-1.5 pr-4 pl-2 text-left transition ${isActive
                      ? 'border-amber-500 bg-amber-500/15 text-white'
                      : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                      }`}
                  >
                    {author?.photoUrl ? (
                      <img
                        src={author.photoUrl}
                        alt={author.name}
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-300">
                        {(author?.name || '?').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="text-sm font-medium">{author?.name || 'Користувач'}</span>
                  </button>
                )
              })}
            </div>

            {activeTierList && (
              <TierListBoard
                category={category}
                tierList={activeTierList}
                currentUser={currentUser}
                readOnly
              />
            )}
          </>
        )}
      </section>

      {/* Edit Category Modal */}
      {showEditCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
          >
            <h3 className="text-lg font-bold text-white">Редагувати категорію</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Назва</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">URL фото</label>
                <input
                  type="url"
                  value={catImage}
                  onChange={(e) => setCatImage(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEditCat(false)}
                className="rounded-xl px-4 py-2 text-sm text-zinc-400 hover:bg-zinc-800"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
              >
                Зберегти
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manage Editors Modal */}
      {showEditorsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <h3 className="text-lg font-bold text-white">Редактори пінів</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Обрані користувачі зможуть додавати та редагувати піни в цій категорії.
            </p>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {users.map((u) => {
                const isCatOwner = u.id === category.ownerId
                const checked = isCatOwner || category.allowedEditors?.includes(u.id)
                return (
                  <label
                    key={u.id}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2"
                  >
                    <span className="text-sm text-zinc-200">
                      {u.name} {isCatOwner && <span className="text-xs text-amber-400">(Адмін)</span>}
                    </span>
                    <input
                      type="checkbox"
                      disabled={isCatOwner}
                      checked={Boolean(checked)}
                      onChange={() => toggleEditor(u.id)}
                      className="h-4 w-4 accent-amber-500"
                    />
                  </label>
                )
              })}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowEditorsModal(false)}
                className="rounded-xl bg-zinc-800 px-4 py-2 text-sm text-white hover:bg-zinc-700"
              >
                Готово
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
