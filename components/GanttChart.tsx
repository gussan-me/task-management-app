"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Gantt, ViewMode, type Task } from "gantt-task-react"
import "gantt-task-react/dist/index.css"
import type { GanttTask } from "@/types"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Avatar } from "@/components/ui/avatar"
import { useTaskFilters } from "@/components/task-filters-provider"
import { useTasksRefresh } from "@/components/tasks-refresh-provider"
import { TaskSidePanel } from "@/components/TaskSidePanel"
import { withTaskParam } from "@/lib/url-params"
import type { AppUser } from "@/types"

function toLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number)
  return new Date(y, m - 1, d)
}

function formatDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

const ROW_HEIGHT = 44
const DUMMY_ID_PREFIX = "__dummy-"

/** ツールバー・ヘッダー分を差し引いた、画面いっぱいに近いガント表示エリアの高さ */
function useGanttHeight() {
  const [height, setHeight] = useState(600)
  useEffect(() => {
    function update() {
      setHeight(Math.max(400, window.innerHeight - 260))
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])
  return height
}

function GanttTaskListHeader({ headerHeight, rowWidth }: { headerHeight: number; rowWidth: string }) {
  return (
    <div
      style={{ height: headerHeight, width: rowWidth }}
      className="flex items-center justify-center border-b border-border text-xs text-muted-foreground"
    >
      担当
    </div>
  )
}

/** 担当者アバター専用列。gantt-task-reactはバーごとの装飾拡張点を持たないため、
 * 縦スクロールが自動同期される左側リスト部分を丸ごと差し替えて表示する */
function createGanttTaskListTable(assigneeByTaskId: Record<string, string | null>) {
  return function GanttTaskListTable({ tasks, rowHeight, rowWidth }: { tasks: Task[]; rowHeight: number; rowWidth: string }) {
    return (
      <div style={{ width: rowWidth }}>
        {tasks.map((t) => (
          <div
            key={t.id}
            style={{ height: rowHeight }}
            className="flex items-center justify-center border-b border-border"
          >
            {!t.id.startsWith(DUMMY_ID_PREFIX) && <Avatar name={assigneeByTaskId[t.id] ?? null} />}
          </div>
        ))}
      </div>
    )
  }
}

export function GanttChart() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { search, assigneeFilters, epicFilter, tagFilter, hideCompleted } = useTaskFilters()
  const { version, bump } = useTasksRefresh()
  const [rawTasks, setRawTasks] = useState<GanttTask[]>([])
  const [users, setUsers] = useState<AppUser[]>([])
  const [error, setError] = useState<string | null>(null)
  const [viewDate, setViewDate] = useState<Date>(new Date())
  const maxGanttHeight = useGanttHeight()
  const taskParam = searchParams.get("task")
  const openTaskId = taskParam ? Number(taskParam) : null

  function openTask(id: number | null) {
    router.replace(`${pathname}?${withTaskParam(searchParams, id)}`, { scroll: false })
  }
  /** onDateChangeはドラッグでの日付変更時のみ呼ばれるが、直後にネイティブのclickイベントも
   * 必ず発火してしまう（gantt-task-reactはドラッグとクリックを区別しない）ため、直前のドラッグを
   * 検知してその1回だけonClickを無視するためのフラグ */
  const justChangedDateRef = useRef(false)

  const fetchGanttTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/gantt")
      if (!res.ok) throw new Error("Failed to fetch")
      const data: GanttTask[] = await res.json()
      setRawTasks(data)
    } catch (err) {
      console.error("ガントデータ取得エラー", err)
      setError("ガントチャートの読み込みに失敗しました")
    }
  }, [])

  useEffect(() => {
    fetchGanttTasks()
  }, [fetchGanttTasks, version])

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then(setUsers)
      .catch(() => {})
  }, [])

  const assigneeByTaskId = useMemo(
    () => Object.fromEntries(rawTasks.map((t) => [String(t.task_id), t.assignee])),
    [rawTasks]
  )
  const ganttTaskListTable = useMemo(() => createGanttTaskListTable(assigneeByTaskId), [assigneeByTaskId])

  const selectedUsers = assigneeFilters
    .map((email) => users.find((u) => u.email === email))
    .filter((u): u is AppUser => Boolean(u))

  const tasks: Task[] = rawTasks
    .filter((t) => t.start_date && t.end_date)
    .filter((t) => !search || t.title.toLowerCase().includes(search.toLowerCase()))
    .filter((t) => selectedUsers.length === 0 || selectedUsers.some((u) => t.assignee === u.email || t.assignee === u.display_name))
    .filter((t) => !epicFilter || t.epic_id === epicFilter)
    .filter((t) => !tagFilter || t.tag_ids.includes(tagFilter))
    .filter((t) => !hideCompleted || !t.is_done)
    .map((t) => ({
      id: String(t.task_id),
      name: t.parent_title ? `└ ${t.title}` : t.title,
      type: t.is_milestone ? "milestone" : "task",
      start: toLocalDate(t.start_date),
      end: toLocalDate(t.end_date),
      progress: Math.round(t.progress_rate * 100),
      dependencies: t.depends_on_task_id ? [String(t.depends_on_task_id)] : undefined,
      isDisabled: false,
      styles: t.is_done
        ? {
            progressColor: "var(--muted-foreground)",
            progressSelectedColor: "var(--muted-foreground)",
            backgroundColor: "var(--muted)",
            backgroundSelectedColor: "var(--muted)",
          }
        : {
            progressColor: "var(--primary)",
            progressSelectedColor: "var(--primary)",
          },
    }))

  if (error) return <div className="p-8 text-red-500">{error}</div>

  if (rawTasks.length === 0) {
    return (
      <div className="p-6 space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (tasks.length === 0) {
    return <div className="p-8 text-muted-foreground">検索条件に一致するタスクがありません</div>
  }

  // タスク数が画面を埋めるのに満たない場合、透明なダミー行を足してグリッド背景（縞模様・縦線・
  // 今日ハイライト）が画面の下まで途切れず続くようにする。gantt-task-react内部の描画範囲は
  // tasks.length * rowHeightで決まり、ganttHeight prop自体は描画範囲に影響しないため。
  const dummyCount = Math.max(0, Math.ceil(maxGanttHeight / ROW_HEIGHT) - tasks.length)
  const dummyTasks: Task[] = Array.from({ length: dummyCount }, (_, i) => ({
    id: `${DUMMY_ID_PREFIX}${i}`,
    name: "",
    type: "task",
    start: tasks[0].start,
    end: tasks[0].start,
    progress: 0,
    isDisabled: true,
    styles: {
      backgroundColor: "transparent",
      backgroundSelectedColor: "transparent",
      progressColor: "transparent",
      progressSelectedColor: "transparent",
    },
  }))
  const tasksWithPadding = [...tasks, ...dummyTasks]

  async function handleDateChange(task: Task) {
    if (task.id.startsWith(DUMMY_ID_PREFIX)) return
    justChangedDateRef.current = true
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start_date: formatDate(task.start), end_date: formatDate(task.end) }),
      })
      if (!res.ok) throw new Error("Failed to update")
      await fetchGanttTasks()
      bump()
    } catch (err) {
      console.error("ガント日付更新エラー", err)
    }
  }

  return (
    <div className="p-6 flex flex-col min-h-[calc(100vh-3.5rem)]">
      <div className="flex items-center gap-3 mb-4 shrink-0">
        <button
          onClick={() => setViewDate(new Date())}
          className="px-3 py-1.5 rounded-md text-sm bg-muted text-muted-foreground hover:text-foreground transition-colors"
        >
          今日
        </button>
      </div>
      <Card className="overflow-x-auto flex-1">
        <CardContent className="p-4">
          <Gantt
            tasks={tasksWithPadding}
            viewMode={ViewMode.Day}
            viewDate={viewDate}
            locale="ja-JP"
            listCellWidth="56px"
            TaskListHeader={GanttTaskListHeader}
            TaskListTable={ganttTaskListTable}
            columnWidth={56}
            headerHeight={56}
            rowHeight={ROW_HEIGHT}
            ganttHeight={maxGanttHeight}
            barCornerRadius={4}
            fontSize="13px"
            todayColor="rgba(41, 181, 232, 0.12)"
            onClick={(task) => {
              if (justChangedDateRef.current) {
                justChangedDateRef.current = false
                return
              }
              if (task.id.startsWith(DUMMY_ID_PREFIX)) return
              openTask(Number(task.id))
            }}
            onDateChange={handleDateChange}
          />
        </CardContent>
      </Card>
      <TaskSidePanel
        taskId={openTaskId}
        onClose={() => openTask(null)}
        onUpdated={() => {
          fetchGanttTasks()
          bump()
        }}
      />
    </div>
  )
}
