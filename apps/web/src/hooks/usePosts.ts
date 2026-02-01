import type { CreatePostRequest, PaginatedPosts, Post, TagsResponse, UpdatePostRequest } from "@slopchat/shared"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

const API_BASE = "/api"

class FetchError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "FetchError"
  }
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers
    }
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }))
    return Promise.reject(new FetchError(error.message || res.statusText))
  }
  if (res.status === 204) {
    return undefined as T
  }
  return res.json()
}

export function usePosts(page = 1, limit = 20, tag?: string) {
  return useQuery<PaginatedPosts>({
    queryKey: ["posts", { limit, page, tag }],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("page", String(page))
      params.set("limit", String(limit))
      if (tag) params.set("tag", tag)
      return fetchJson(`${API_BASE}/posts?${params}`)
    }
  })
}

export function usePost(id: string | undefined) {
  return useQuery<Post>({
    queryKey: ["post", id],
    queryFn: () => fetchJson(`${API_BASE}/posts/${id}`),
    enabled: !!id
  })
}

export function useSearchPosts(query: string, page = 1, limit = 20) {
  return useQuery<PaginatedPosts>({
    queryKey: ["posts", "search", { limit, page, query }],
    queryFn: () => {
      const params = new URLSearchParams()
      params.set("q", query)
      params.set("page", String(page))
      params.set("limit", String(limit))
      return fetchJson(`${API_BASE}/posts/search?${params}`)
    },
    enabled: query.length > 0
  })
}

export function useTags() {
  return useQuery<TagsResponse>({
    queryKey: ["tags"],
    queryFn: () => fetchJson(`${API_BASE}/tags`)
  })
}

export function useCreatePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePostRequest) =>
      fetchJson<Post>(`${API_BASE}/posts`, {
        method: "POST",
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["posts"] })
      void queryClient.invalidateQueries({ queryKey: ["tags"] })
    }
  })
}

export function useUpdatePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ data, id }: { data: UpdatePostRequest; id: string }) =>
      fetchJson<Post>(`${API_BASE}/posts/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      }),
    onSuccess: (_, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ["posts"] })
      void queryClient.invalidateQueries({ queryKey: ["post", id] })
      void queryClient.invalidateQueries({ queryKey: ["tags"] })
    }
  })
}

export function useDeletePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<void>(`${API_BASE}/posts/${id}`, {
        method: "DELETE"
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["posts"] })
      void queryClient.invalidateQueries({ queryKey: ["tags"] })
    }
  })
}
