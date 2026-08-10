"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"
import type { TaskStatusOption } from "@/types"
import { useTasksRefresh } from "@/components/tasks-refresh-provider"

interface StatusesContextValue {
  statuses: TaskStatusOption[]
  defaultNotDoneStatusId: string | null
  defaultDoneStatusId: string | null
  isLoading: boolean
  refetch: () => Promise<void>
  /** 2列の並び順をローカルで即座に入れ替える（楽観的更新。sort_order自体はrefetchで後から追従する） */
  swapAdjacent: (idA: string, idB: string) => void
}

const StatusesContext = createContext<StatusesContextValue>({
  statuses: [],
  defaultNotDoneStatusId: null,
  defaultDoneStatusId: null,
  isLoading: true,
  refetch: async () => {},
  swapAdjacent: () => {},
})

export function useStatuses() {
  return useContext(StatusesContext)
}

export function StatusesProvider({ children }: { children: React.ReactNode }) {
  const { version } = useTasksRefresh()
  const [statuses, setStatuses] = useState<TaskStatusOption[]>([])
  const [defaultNotDoneStatusId, setDefaultNotDoneStatusId] = useState<string | null>(null)
  const [defaultDoneStatusId, setDefaultDoneStatusId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refetch = useCallback(async () => {
    try {
      const res = await fetch("/api/statuses")
      if (!res.ok) throw new Error("Failed to fetch statuses")
      const data = await res.json()
      setStatuses(data.statuses)
      setDefaultNotDoneStatusId(data.defaultNotDoneStatusId)
      setDefaultDoneStatusId(data.defaultDoneStatusId)
    } catch (err) {
      console.error("ステータス取得エラー", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch, version])

  const swapAdjacent = useCallback((idA: string, idB: string) => {
    setStatuses((prev) => {
      const idxA = prev.findIndex((s) => s.status_id === idA)
      const idxB = prev.findIndex((s) => s.status_id === idB)
      if (idxA === -1 || idxB === -1) return prev
      const next = [...prev]
      ;[next[idxA], next[idxB]] = [next[idxB], next[idxA]]
      return next
    })
  }, [])

  return (
    <StatusesContext.Provider
      value={{ statuses, defaultNotDoneStatusId, defaultDoneStatusId, isLoading, refetch, swapAdjacent }}
    >
      {children}
    </StatusesContext.Provider>
  )
}
