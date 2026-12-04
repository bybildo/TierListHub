import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Trash2 } from 'lucide-react'
import {
  useCategories,
  useCategoryTierLists,
  useDeleteTierList,
  useUsers,
} from '../hooks/useTierListQueries'
import TierListBoard from '../components/TierListBoard'

export default function TierListViewPage({ currentUser }) {
  const { categoryId, tierListId } = useParams()
  const navigate = useNavigate()

  const { data: categories = [] } = useCategories()
  const { data: users = [] } = useUsers()
  const { data: tierLists = [], isLoading: loadingLists } = useCategoryTierLists(categoryId)
  const deleteTierListMutation = useDeleteTierList(categoryId)

  const category = useMemo(
    () => categories.find((c) => c.id === categoryId) || null,
    [categories, categoryId],
  )
  const tierList = useMemo(
    () => tierLists.find((tl) => tl.id === tierListId) || null,
    [tierLists, tierListId],
  )
  const author = useMemo(
    () => (tierList ? users.find((u) => u.id === tierList.userId) : null),
    [users, tierList],
  )

  const isOwner = Boolean(currentUser && tierList && currentUser.id === tierList.userId)
  const isCategoryAdmin = Boolean(currentUser && category && currentUser.id === category.ownerId)

  const handleDeleteTierList = async () => {
    if (!tierList || !window.confirm('Видалити свій тір-ліст у цій категорії?')) return
    await deleteTierListMutation.mutateAsync(tierList.id)
    navigate(`/category/${categoryId}`)
  }

  if (loadingLists) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="h-64 animate-pulse rounded-2xl bg-zinc-900" />
      </div>
    )
  }

  if (!tierList || !category) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-lg text-zinc-300">Тір-ліст не знайдено</p>
        <button
          onClick={() => navigate(`/category/${categoryId}`)}
          className="mt-4 rounded-xl bg-zinc-800 px-4 py-2 text-sm text-white hover:bg-zinc-700"
        >
          Назад до категорії
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <button
        onClick={() => navigate(`/category/${categoryId}`)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {category.name}
      </button>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{category.name}</h1>
          <p className="mt-1 text-sm text-zinc-400">Автор: {author?.name || 'Користувач'}</p>
        </div>

        {isOwner && !isCategoryAdmin && (
          <button
            onClick={handleDeleteTierList}
            disabled={deleteTierListMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <TierListBoard category={category} tierList={tierList} currentUser={currentUser} />
    </div>
  )
}
