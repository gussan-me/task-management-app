"use client"

import { createContext, useContext, useState, useCallback } from "react"

interface TasksRefreshValue {
  version: number
  bump: () => void
}

const TasksRefreshContext = createContext<TasksRefreshValue>({ version: 0, bump: () => {} })

export function useTasksRefresh() {
  return useContext(TasksRefreshContext)
}

export function TasksRefreshProvider({ children }: { children: React.ReactNode }) {
  const [version, setVersion] = useState(0)
  const bump = useCallback(() => setVersion((v) => v + 1), [])

  return (
    <TasksRefreshContext.Provider value={{ version, bump }}>
      {children}
    </TasksRefreshContext.Provider>
  )
}
