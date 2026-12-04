import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCategory,
  createPin,
  createTierList,
  deleteCategory,
  deletePin,
  deleteTierList,
  fetchCategories,
  fetchCategoryPins,
  fetchCategoryTierLists,
  fetchUsers,
  updateCategory,
  updatePin,
  updateTierList,
  updateUserProfile,
} from '../api/firestoreApi'

export const queryKeys = {
  users: ['users'],
  categories: ['categories'],
  pins: (categoryId) => ['pins', categoryId],
  tierLists: (categoryId) => ['tierLists', categoryId],
}

export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: fetchUsers,
  })
}

export function useUpdateUserProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, updates }) => updateUserProfile(userId, updates),
    onMutate: async ({ userId, updates }) => {
      const prev = qc.getQueryData(queryKeys.users)
      const safeUpdates = { ...updates }
      delete safeUpdates.pattern
      qc.setQueryData(queryKeys.users, (old = []) =>
        old.map((u) => (u.id === userId ? { ...u, ...safeUpdates } : u)),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.users, ctx.prev)
    },
  })
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchCategories,
  })
}

export function useCategoryPins(categoryId) {
  return useQuery({
    queryKey: queryKeys.pins(categoryId),
    queryFn: () => fetchCategoryPins(categoryId),
    enabled: Boolean(categoryId),
  })
}

export function useCategoryTierLists(categoryId) {
  return useQuery({
    queryKey: queryKeys.tierLists(categoryId),
    queryFn: () => fetchCategoryTierLists(categoryId),
    enabled: Boolean(categoryId),
  })
}

export function useCreateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createCategory,
    onSuccess: (newCategory) => {
      qc.setQueryData(queryKeys.categories, (old = []) => [...old, newCategory])
    },
  })
}

export function useUpdateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ categoryId, updates }) => updateCategory(categoryId, updates),
    onMutate: async ({ categoryId, updates }) => {
      // Локально оновлюємо кеш одразу, без повторного GET-запиту
      const prev = qc.getQueryData(queryKeys.categories)
      qc.setQueryData(queryKeys.categories, (old = []) =>
        old.map((cat) => (cat.id === categoryId ? { ...cat, ...updates } : cat)),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.categories, ctx.prev)
    },
  })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteCategory,
    onMutate: async (categoryId) => {
      const prev = qc.getQueryData(queryKeys.categories)
      qc.setQueryData(queryKeys.categories, (old = []) =>
        old.filter((cat) => cat.id !== categoryId),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.categories, ctx.prev)
    },
  })
}

export function useCreatePin(categoryId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => createPin(categoryId, data),
    onSuccess: (newPin) => {
      qc.setQueryData(queryKeys.pins(categoryId), (old = []) => [...old, newPin])
    },
  })
}

export function useUpdatePin(categoryId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ pinId, updates }) => updatePin(categoryId, pinId, updates),
    onMutate: async ({ pinId, updates }) => {
      // Оновлюємо пін локально в кеші, не роблячи GET до бази
      const prev = qc.getQueryData(queryKeys.pins(categoryId))
      qc.setQueryData(queryKeys.pins(categoryId), (old = []) =>
        old.map((p) => (p.id === pinId ? { ...p, ...updates } : p)),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.pins(categoryId), ctx.prev)
    },
  })
}

export function useDeletePin(categoryId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (pinId) => deletePin(categoryId, pinId),
    onMutate: async (pinId) => {
      const prev = qc.getQueryData(queryKeys.pins(categoryId))
      qc.setQueryData(queryKeys.pins(categoryId), (old = []) =>
        old.filter((p) => p.id !== pinId),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.pins(categoryId), ctx.prev)
    },
  })
}

export function useCreateTierList(categoryId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createTierList,
    onSuccess: (newList) => {
      qc.setQueryData(queryKeys.tierLists(categoryId), (old = []) => [...old, newList])
    },
  })
}

export function useUpdateTierList(categoryId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ tierListId, updates }) => updateTierList(tierListId, updates),
    onMutate: async ({ tierListId, updates }) => {
      const prev = qc.getQueryData(queryKeys.tierLists(categoryId))
      qc.setQueryData(queryKeys.tierLists(categoryId), (old = []) =>
        old.map((tl) => (tl.id === tierListId ? { ...tl, ...updates } : tl)),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.tierLists(categoryId), ctx.prev)
    },
  })
}

export function useDeleteTierList(categoryId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteTierList,
    onMutate: async (tierListId) => {
      const prev = qc.getQueryData(queryKeys.tierLists(categoryId))
      qc.setQueryData(queryKeys.tierLists(categoryId), (old = []) =>
        old.filter((tl) => tl.id !== tierListId),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.tierLists(categoryId), ctx.prev)
    },
  })
}
