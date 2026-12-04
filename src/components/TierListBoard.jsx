import { useMemo, useState } from 'react'
import { Edit3, Eye, EyeOff, Plus, Search, Trash2, Loader2 } from 'lucide-react'
import {
  useCategoryPins,
  useCreatePin,
  useDeletePin,
  useUpdatePin,
  useUpdateTierList,
} from '../hooks/useTierListQueries'
import { searchImages } from '../serpapi'

const TIERS = [
  { id: 's', label: 'S', bg: 'bg-amber-400 text-black' },
  { id: 'a', label: 'A', bg: 'bg-amber-500 text-black' },
  { id: 'b', label: 'B', bg: 'bg-orange-500  text-black' },
  { id: 'c', label: 'C', bg: 'bg-red-500  text-black' },
  { id: 'd', label: 'D', bg: 'bg-red-600  text-black' },
]

export default function TierListBoard({ category, tierList, currentUser, readOnly = false }) {
  const categoryId = category.id
  const { data: pins = [], isLoading: loadingPins } = useCategoryPins(categoryId)

  const updateTierListMutation = useUpdateTierList(categoryId)
  const createPinMutation = useCreatePin(categoryId)
  const updatePinMutation = useUpdatePin(categoryId)
  const deletePinMutation = useDeletePin(categoryId)

  const [selectedPinId, setSelectedPinId] = useState(null)
  const [draggedPinId, setDraggedPinId] = useState(null)
  const [dragOverPinId, setDragOverPinId] = useState(null)
  const [dragOverSide, setDragOverSide] = useState('before')
  const [showHidden, setShowHidden] = useState(false)
  const [expandedTextIds, setExpandedTextIds] = useState(() => new Set())
  const [previewPin, setPreviewPin] = useState(null)

  const [editPinsMode, setEditPinsMode] = useState(false)
  const [editPinModal, setEditPinModal] = useState(null)
  const [editPinText, setEditPinText] = useState('')
  const [editPinImage, setEditPinImage] = useState('')

  const [newPinText, setNewPinText] = useState('')
  const [newPinImage, setNewPinImage] = useState('')

  const [showImageSearch, setShowImageSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchingImages, setSearchingImages] = useState(false)
  const [searchError, setSearchError] = useState('')

  const isOwner = !readOnly && Boolean(currentUser && tierList && currentUser.id === tierList.userId)
  const isEditor =
    !readOnly &&
    Boolean(
      currentUser &&
      category &&
      (currentUser.id === category.ownerId || category.allowedEditors?.includes(currentUser.id)),
    )

  const pinsMap = useMemo(() => {
    const map = new Map()
    pins.forEach((p) => map.set(p.id, p))
    return map
  }, [pins])

  const computed = useMemo(() => {
    if (!tierList) {
      return { s: [], a: [], b: [], c: [], d: [], hidden: [], unallocated: [] }
    }
    const base = tierList.tiers || {}
    const s = (base.s || []).filter((id) => pinsMap.has(id))
    const a = (base.a || []).filter((id) => pinsMap.has(id))
    const b = (base.b || []).filter((id) => pinsMap.has(id))
    const c = (base.c || []).filter((id) => pinsMap.has(id))
    const d = (base.d || []).filter((id) => pinsMap.has(id))
    const hidden = (base.unranked || []).filter((id) => pinsMap.has(id))

    const usedSet = new Set([...s, ...a, ...b, ...c, ...d, ...hidden])
    const unallocated = pins.filter((p) => !usedSet.has(p.id)).map((p) => p.id)

    return { s, a, b, c, d, hidden, unallocated }
  }, [tierList, pins, pinsMap])

  const movePinToTier = (pinId, targetTier, targetPinId = null, side = 'before') => {
    if (!isOwner || !pinId || !tierList) return
    if (pinId === targetPinId) return

    const nextTiers = {
      s: computed.s.filter((id) => id !== pinId),
      a: computed.a.filter((id) => id !== pinId),
      b: computed.b.filter((id) => id !== pinId),
      c: computed.c.filter((id) => id !== pinId),
      d: computed.d.filter((id) => id !== pinId),
      unranked: computed.hidden.filter((id) => id !== pinId),
    }

    if (targetTier !== 'unallocated') {
      const dbKey = targetTier === 'hidden' ? 'unranked' : targetTier
      const targetArr = [...nextTiers[dbKey]]
      if (targetPinId) {
        const idx = targetArr.indexOf(targetPinId)
        if (idx !== -1) {
          targetArr.splice(side === 'after' ? idx + 1 : idx, 0, pinId)
        } else {
          targetArr.push(pinId)
        }
      } else {
        targetArr.push(pinId)
      }
      nextTiers[dbKey] = targetArr
    }

    setSelectedPinId(null)
    setDraggedPinId(null)
    setDragOverPinId(null)

    updateTierListMutation.mutate({
      tierListId: tierList.id,
      updates: { tiers: nextTiers },
    })
  }

  const toggleExpandText = (e, pinId) => {
    e.stopPropagation()
    setExpandedTextIds((prev) => {
      const next = new Set(prev)
      if (next.has(pinId)) next.delete(pinId)
      else next.add(pinId)
      return next
    })
  }

  const handleAddPinBottom = async (e) => {
    e.preventDefault()
    if (!newPinText.trim() || !isEditor) return
    await createPinMutation.mutateAsync({
      text: newPinText.trim(),
      imageUrl: newPinImage.trim(),
      addedBy: currentUser.id,
    })
    setNewPinText('')
    setNewPinImage('')
  }

  const openImageSearchModal = () => {
    setSearchQuery(newPinText.trim())
    setSearchResults([])
    setSearchError('')
    setShowImageSearch(true)
  }

  const runImageSearch = async (q) => {
    if (!q.trim()) return
    setSearchingImages(true)
    setSearchError('')
    try {
      const results = await searchImages(q.trim())
      setSearchResults(results)
    } catch (err) {
      setSearchError(err.message || 'Помилка пошуку зображень')
    } finally {
      setSearchingImages(false)
    }
  }

  const handleSaveEditPin = async (e) => {
    e.preventDefault()
    if (!editPinText.trim() || !editPinModal) return
    await updatePinMutation.mutateAsync({
      pinId: editPinModal.id,
      updates: { text: editPinText.trim(), imageUrl: editPinImage.trim() },
    })
    setEditPinModal(null)
  }

  if (loadingPins) {
    return <div className="h-64 animate-pulse rounded-2xl bg-zinc-900" />
  }

  const renderPin = (pinId, tierId) => {
    const pin = pinsMap.get(pinId)
    if (!pin) return null
    const isSelected = selectedPinId === pinId
    const isDragOver = dragOverPinId === pinId && draggedPinId !== pinId
    const isExpanded = expandedTextIds.has(pinId)

    return (
      <div
        key={pinId}
        draggable={isOwner && !editPinsMode}
        onDragStart={(e) => {
          if (!isOwner || editPinsMode) return
          e.dataTransfer.effectAllowed = 'move'
          setDraggedPinId(pinId)
        }}
        onDragEnd={() => {
          setDraggedPinId(null)
          setDragOverPinId(null)
        }}
        onDragOver={(e) => {
          if (!isOwner || editPinsMode || !draggedPinId || draggedPinId === pinId) return
          e.preventDefault()
          e.stopPropagation()
          const rect = e.currentTarget.getBoundingClientRect()
          const side = e.clientX < rect.left + rect.width / 2 ? 'before' : 'after'
          setDragOverPinId(pinId)
          setDragOverSide(side)
        }}
        onDrop={(e) => {
          if (!isOwner || editPinsMode || !draggedPinId) return
          e.preventDefault()
          e.stopPropagation()
          movePinToTier(draggedPinId, tierId, pinId, dragOverSide)
        }}
        onContextMenu={(e) => {
          if (isOwner && !editPinsMode && tierId === 'unallocated') {
            e.preventDefault()
            e.stopPropagation()
            movePinToTier(pinId, 'hidden')
          }
        }}
        onClick={(e) => {
          e.stopPropagation()
          if (readOnly) {
            setPreviewPin(pin)
            return
          }
          if (editPinsMode && isEditor) {
            setEditPinText(pin.text)
            setEditPinImage(pin.imageUrl || '')
            setEditPinModal(pin)
            return
          }
          if (!isOwner) return
          if (selectedPinId && selectedPinId !== pinId) {
            movePinToTier(selectedPinId, tierId, pinId, 'before')
          } else {
            setSelectedPinId(isSelected ? null : pinId)
          }
        }}
        className={`group relative flex w-24 shrink-0 flex-col overflow-hidden rounded-lg border bg-zinc-900 transition ${isOwner || (editPinsMode && isEditor) ? 'cursor-pointer' : ''
          } ${isSelected
            ? 'border-amber-400 ring-2 ring-amber-400/60'
            : editPinsMode && isEditor
              ? 'border-amber-500/50 hover:border-amber-400'
              : 'border-zinc-700'
          } ${isDragOver
            ? dragOverSide === 'before'
              ? 'border-l-4 border-l-sky-400'
              : 'border-r-4 border-r-sky-400'
            : ''
          }`}
      >
        <div className="relative h-24 w-24 shrink-0 bg-zinc-800">
          {pin.imageUrl ? (
            <img
              src={pin.imageUrl}
              alt={pin.text}
              draggable={false}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-1 text-center text-[11px] text-zinc-400">
              Без фото
            </div>
          )}
          {editPinsMode && isEditor && (
            <div className="absolute top-1 right-1 rounded bg-black/75 p-1 text-amber-400">
              <Edit3 className="h-3 w-3" />
            </div>
          )}
        </div>
        <div
          onClick={(e) => toggleExpandText(e, pinId)}
          title="Натисніть, щоб розгорнути текст"
          className={`px-1.5 py-1 text-center text-[11px] leading-tight text-zinc-200 ${isExpanded ? 'break-words' : 'line-clamp-2'
            }`}
        >
          {pin.text}
        </div>
      </div>
    )
  }

  return (
    <div>
      {(isOwner || isEditor) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-zinc-400">
            {editPinsMode
              ? 'Режим редагування: натисни на пін, щоб змінити текст або фото'
              : isOwner
                ? 'Перетягуй піни або натисни на пін, щоб перемістити'
                : ''}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {isEditor && (
              <button
                onClick={() => {
                  setEditPinsMode((v) => !v)
                  setSelectedPinId(null)
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${editPinsMode
                    ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                  }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                {editPinsMode ? 'Завершити редагування' : 'Режим редагування'}
              </button>
            )}

            {isOwner && (
              <button
                onClick={() => setShowHidden((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                {showHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showHidden
                  ? `Сховати приховані (${computed.hidden.length})`
                  : `Показати приховані (${computed.hidden.length})`}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
        {TIERS.map((tier) => (
          <div
            key={tier.id}
            onDragOver={(e) => isOwner && !editPinsMode && e.preventDefault()}
            onDrop={() =>
              isOwner && !editPinsMode && draggedPinId && movePinToTier(draggedPinId, tier.id)
            }
            onClick={() =>
              isOwner && !editPinsMode && selectedPinId && movePinToTier(selectedPinId, tier.id)
            }
            className="flex min-h-28 border-b border-zinc-800 last:border-b-0"
          >
            <div
              className={`flex w-16 shrink-0 items-center justify-center text-xl font-black sm:w-20 ${tier.bg}`}
            >
              {tier.label}
            </div>
            <div className="flex flex-1 flex-wrap items-start gap-2 p-2">
              {computed[tier.id].map((id) => renderPin(id, tier.id))}
            </div>
          </div>
        ))}
      </div>

      {isOwner && showHidden && (
        <div
          onDragOver={(e) => !editPinsMode && e.preventDefault()}
          onDrop={() => !editPinsMode && draggedPinId && movePinToTier(draggedPinId, 'hidden')}
          onClick={() => !editPinsMode && selectedPinId && movePinToTier(selectedPinId, 'hidden')}
          className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
        >
          <h3 className="mb-3 text-sm font-semibold text-zinc-400">
            Приховані ({computed.hidden.length})
          </h3>
          <div className="flex flex-wrap items-start gap-2">
            {computed.hidden.length === 0 ? (
              <p className="text-xs text-zinc-500">Прихованих пінів немає</p>
            ) : (
              computed.hidden.map((id) => renderPin(id, 'hidden'))
            )}
          </div>
        </div>
      )}

      {isOwner && computed.unallocated.length > 0 && (
        <div
          onDragOver={(e) => !editPinsMode && e.preventDefault()}
          onDrop={() =>
            !editPinsMode && draggedPinId && movePinToTier(draggedPinId, 'unallocated')
          }
          onClick={() =>
            !editPinsMode && selectedPinId && movePinToTier(selectedPinId, 'unallocated')
          }
          className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4"
        >
          <h3 className="mb-3 text-sm font-semibold text-zinc-400">
            Нерозподілені ({computed.unallocated.length})
          </h3>
          <div className="flex flex-wrap items-start gap-2">
            {computed.unallocated.map((id) => renderPin(id, 'unallocated'))}
          </div>
        </div>
      )}

      {isEditor && (
        <form
          onSubmit={handleAddPinBottom}
          className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
        >
          <h3 className="mb-3 text-sm font-semibold text-zinc-200">Додати новий пін</h3>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              required
              value={newPinText}
              onChange={(e) => setNewPinText(e.target.value)}
              placeholder="Назва піна..."
              className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
            <div className="flex flex-1 gap-2">
              <input
                type="url"
                value={newPinImage}
                onChange={(e) => setNewPinImage(e.target.value)}
                placeholder="URL фото (або оберіть через пошук)"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={openImageSearchModal}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-700"
                title="Пошук фото через SerpApi"
              >
                <Search className="h-4 w-4 text-amber-400" />
                Фото
              </button>
            </div>
            <button
              type="submit"
              disabled={createPinMutation.isPending}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Додати
            </button>
          </div>
        </form>
      )}

      {showImageSearch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-5xl flex-col rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Пошук фото</h3>
              <button
                onClick={() => setShowImageSearch(false)}
                className="rounded-lg px-2 py-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                runImageSearch(searchQuery)
              }}
              className="mb-4 flex gap-2"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Введіть запит для пошуку..."
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={searchingImages}
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
              >
                {searchingImages ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Шукати'}
              </button>
            </form>

            {searchError && <p className="mb-3 text-xs text-red-400">{searchError}</p>}

            <div className="flex-1 overflow-y-auto pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">              <div className="grid grid-cols-3 gap-3 sm:grid-cols-8">
              {searchResults.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setNewPinImage(img.original || img.thumbnail)
                    setShowImageSearch(false)
                  }}
                  className="aspect-square w-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 transition hover:border-amber-400"
                >
                  <img
                    src={img.thumbnail || img.original}
                    alt={img.title}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
              {!searchingImages && searchResults.length === 0 && !searchError && (
                <p className="col-span-full py-10 text-center text-sm text-zinc-500">
                  Введіть назву та натисніть «Шукати»
                </p>
              )}
            </div>
            </div>
          </div>
        </div>
      )}

      {editPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEditPin}
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
          >
            <h3 className="text-lg font-bold text-white">Редагувати пін</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Назва / Текст</label>
                <input
                  type="text"
                  required
                  value={editPinText}
                  onChange={(e) => setEditPinText(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">URL картинки</label>
                <input
                  type="url"
                  value={editPinImage}
                  onChange={(e) => setEditPinImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  deletePinMutation.mutate(editPinModal.id)
                  setEditPinModal(null)
                }}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4" />
                Видалити
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditPinModal(null)}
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
            </div>
          </form>
        </div>
      )}
      {previewPin && (
        <div
          onClick={() => setPreviewPin(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] max-w-2xl flex-col items-center rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewPin(null)}
              className="absolute top-3 right-3 rounded-lg bg-black/60 px-2.5 py-1 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              ✕
            </button>
            {previewPin.imageUrl ? (
              <img
                src={previewPin.imageUrl}
                alt={previewPin.text}
                className="max-h-[75vh] w-auto rounded-xl object-contain"
              />
            ) : (
              <div className="flex h-48 w-64 items-center justify-center rounded-xl bg-zinc-800 text-sm text-zinc-400">
                Без фото
              </div>
            )}
            <p className="mt-3 text-center text-base font-medium text-white">
              {previewPin.text}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
