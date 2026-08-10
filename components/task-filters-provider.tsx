"use client"

import { createContext, useContext, useState, useCallback } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { encodeAssigneeFilters, decodeAssigneeFilters } from "@/lib/url-params"

interface TaskFiltersValue {
  search: string
  setSearch: (v: string) => void
  /** task_users の email一覧。選ぶたびに追加/解除される複数選択。空配列は未指定（絞り込み無し） */
  assigneeFilters: string[]
  toggleAssigneeFilter: (email: string) => void
  /** epics の epic_id。null は未指定（絞り込み無し） */
  epicFilter: string | null
  setEpicFilter: (v: string | null) => void
  /** tags の tag_id。null は未指定（絞り込み無し） */
  tagFilter: string | null
  setTagFilter: (v: string | null) => void
  /** 完了ステータス（is_done）のタスクを非表示にするか。デフォルトfalse（表示する） */
  hideCompleted: boolean
  setHideCompleted: (v: boolean) => void
}

const TaskFiltersContext = createContext<TaskFiltersValue>({
  search: "",
  setSearch: () => {},
  assigneeFilters: [],
  toggleAssigneeFilter: () => {},
  epicFilter: null,
  setEpicFilter: () => {},
  tagFilter: null,
  setTagFilter: () => {},
  hideCompleted: false,
  setHideCompleted: () => {},
})

export function useTaskFilters() {
  return useContext(TaskFiltersContext)
}

/**
 * 検索語・担当者・エピック・タグの絞り込み状態をq/assignee/epic/tagクエリパラメータに同期する。
 * 共有・ブックマーク・リロード後も絞り込み状態が保持されるようにするため
 */
export function TaskFiltersProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [search, setSearchState] = useState(() => searchParams.get("q") ?? "")
  const [assigneeFilters, setAssigneeFiltersState] = useState<string[]>(() =>
    decodeAssigneeFilters(searchParams.get("assignee"))
  )
  const [epicFilter, setEpicFilterState] = useState<string | null>(() => searchParams.get("epic"))
  const [tagFilter, setTagFilterState] = useState<string | null>(() => searchParams.get("tag"))
  const [hideCompleted, setHideCompletedState] = useState<boolean>(() => searchParams.get("done") === "hide")

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams)
      if (value) params.set(key, value)
      else params.delete(key)
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router, searchParams]
  )

  const setSearch = useCallback(
    (v: string) => {
      setSearchState(v)
      updateParam("q", v || null)
    },
    [updateParam]
  )

  const toggleAssigneeFilter = useCallback(
    (email: string) => {
      const next = assigneeFilters.includes(email)
        ? assigneeFilters.filter((e) => e !== email)
        : [...assigneeFilters, email]
      setAssigneeFiltersState(next)
      updateParam("assignee", next.length > 0 ? encodeAssigneeFilters(next) : null)
    },
    [assigneeFilters, updateParam]
  )

  const setEpicFilter = useCallback(
    (v: string | null) => {
      setEpicFilterState(v)
      updateParam("epic", v)
    },
    [updateParam]
  )

  const setTagFilter = useCallback(
    (v: string | null) => {
      setTagFilterState(v)
      updateParam("tag", v)
    },
    [updateParam]
  )

  const setHideCompleted = useCallback(
    (v: boolean) => {
      setHideCompletedState(v)
      updateParam("done", v ? "hide" : null)
    },
    [updateParam]
  )

  return (
    <TaskFiltersContext.Provider
      value={{
        search,
        setSearch,
        assigneeFilters,
        toggleAssigneeFilter,
        epicFilter,
        setEpicFilter,
        tagFilter,
        setTagFilter,
        hideCompleted,
        setHideCompleted,
      }}
    >
      {children}
    </TaskFiltersContext.Provider>
  )
}
