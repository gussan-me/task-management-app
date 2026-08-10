"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"
import type { Epic } from "@/types"
import { useTasksRefresh } from "@/components/tasks-refresh-provider"

interface EpicsContextValue {
  epics: Epic[]
  isLoading: boolean
  refetch: () => Promise<void>
}

const EpicsContext = createContext<EpicsContextValue>({
  epics: [],
  isLoading: true,
  refetch: async () => {},
})

export function useEpics() {
  return useContext(EpicsContext)
}

export function EpicsProvider({ children }: { children: React.ReactNode }) {
  const { version } = useTasksRefresh()
  const [epics, setEpics] = useState<Epic[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const refetch = useCallback(async () => {
    try {
      const res = await fetch("/api/epics")
      if (!res.ok) throw new Error("Failed to fetch epics")
      const data = await res.json()
      setEpics(data)
    } catch (err) {
      console.error("エピック取得エラー", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch, version])

  return (
    <EpicsContext.Provider value={{ epics, isLoading, refetch }}>
      {children}
    </EpicsContext.Provider>
  )
}
