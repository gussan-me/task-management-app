"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"
import type { Tag } from "@/types"
import { useTasksRefresh } from "@/components/tasks-refresh-provider"

interface TagsContextValue {
  tags: Tag[]
  isLoading: boolean
  refetch: () => Promise<void>
}

const TagsContext = createContext<TagsContextValue>({
  tags: [],
  isLoading: true,
  refetch: async () => {},
})

export function useTags() {
  return useContext(TagsContext)
}

export function TagsProvider({ children }: { children: React.ReactNode }) {
  const { version } = useTasksRefresh()
  const [tags, setTags] = useState<Tag[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const refetch = useCallback(async () => {
    try {
      const res = await fetch("/api/tags")
      if (!res.ok) throw new Error("Failed to fetch tags")
      const data = await res.json()
      setTags(data)
    } catch (err) {
      console.error("タグ取得エラー", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch, version])

  return (
    <TagsContext.Provider value={{ tags, isLoading, refetch }}>
      {children}
    </TagsContext.Provider>
  )
}
