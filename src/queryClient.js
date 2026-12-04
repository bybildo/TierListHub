import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Дані вважаються свіжими назавжди в межах сесії, щоб не робити зайвих GET-запитів при навігації чи ре-рендері
      staleTime: Infinity,
      gcTime: 1000 * 60 * 60, // 1 година в пам'яті
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
})
