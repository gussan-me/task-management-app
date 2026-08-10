"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { TaskDialog } from "@/components/TaskDialog"
import { useStatuses } from "@/components/statuses-provider"
import { useTaskFilters } from "@/components/task-filters-provider"
import { useTasksRefresh } from "@/components/tasks-refresh-provider"
import { getColorClasses } from "@/lib/status-colors"
import { withTaskParam } from "@/lib/url-params"
import type { AppUser, KanbanTask } from "@/types"

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** "YYYY-MM-DD"をローカルタイムのDateとしてパースする（UTCパースだとタイムゾーンによって前日にずれるため） */
function parseYMD(s: string): Date {
  const [y, m, d] = s.split("-").map(Number)
  return new Date(y, m - 1, d)
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"]
const MAX_LANES = 3

interface CalendarBar {
  task: KanbanTask
  colStart: number
  colEnd: number
  isStart: boolean
  isEnd: boolean
}

interface WeekRender {
  week: Date[]
  placed: (CalendarBar & { lane: number; showLabel: boolean })[]
  overflowByCol: number[]
  hasOverflow: boolean
}

/** 週（7日分）の中で、開始日〜終了日が重なるタスクをレーン（段）に振り分ける。
 *  重ならないバー同士は同じレーンに詰め、重なるものは別レーンにして横棒表示を崩さない */
function assignLanes(bars: CalendarBar[]): { placed: (CalendarBar & { lane: number })[]; overflowByCol: number[] } {
  const sorted = [...bars].sort((a, b) => a.colStart - b.colStart || b.colEnd - a.colEnd)
  const laneLastCol: number[] = []
  const placed: (CalendarBar & { lane: number })[] = []
  const overflowByCol = new Array(7).fill(0)

  for (const bar of sorted) {
    let lane = laneLastCol.findIndex((lastCol) => lastCol < bar.colStart)
    if (lane === -1) lane = laneLastCol.length
    if (lane >= MAX_LANES) {
      for (let c = bar.colStart; c <= bar.colEnd; c++) overflowByCol[c]++
      continue
    }
    laneLastCol[lane] = bar.colEnd
    placed.push({ ...bar, lane })
  }
  return { placed, overflowByCol }
}

/** start_date〜end_dateを一直線の帯として表示する月間カレンダー。カンバン・ガントに続く3つ目のビュー */
export function CalendarView() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { statuses } = useStatuses()
  const { search, assigneeFilters, epicFilter, tagFilter, hideCompleted } = useTaskFilters()
  const { version } = useTasksRefresh()
  const [tasks, setTasks] = useState<KanbanTask[]>([])
  const [users, setUsers] = useState<AppUser[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const taskParam = searchParams.get("task")
  const openTaskId = taskParam ? Number(taskParam) : null

  function openTask(id: number | null) {
    router.replace(`${pathname}?${withTaskParam(searchParams, id)}`, { scroll: false })
  }

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks")
      if (!res.ok) throw new Error("Failed to fetch")
      setTasks(await res.json())
    } catch (err) {
      console.error("タスク取得エラー", err)
      setError("タスクの読み込みに失敗しました")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks, version])

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then(setUsers)
      .catch(() => {})
  }, [])

  const statusMap = new Map(statuses.map((s) => [s.status_id, s]))
  const selectedUsers = assigneeFilters
    .map((email) => users.find((u) => u.email === email))
    .filter((u): u is AppUser => Boolean(u))

  const visibleTasks = tasks.filter((t) => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false
    if (selectedUsers.length > 0 && !selectedUsers.some((u) => t.assignee === u.email || t.assignee === u.display_name)) {
      return false
    }
    if (epicFilter && t.epic_id !== epicFilter) return false
    if (tagFilter && !t.tag_ids.includes(tagFilter)) return false
    if (hideCompleted && statusMap.get(t.status)?.is_done) return false
    return true
  })

  // start_date/end_dateの片方しか無いタスクは、もう片方を同じ日として扱い単日表示にする
  const scheduledTasks = visibleTasks
    .filter((t) => t.start_date || t.end_date)
    .map((t) => ({
      task: t,
      start: parseYMD(t.start_date ?? t.end_date!),
      end: parseYMD(t.end_date ?? t.start_date!),
    }))

  const startDay = new Date(viewMonth)
  startDay.setDate(startDay.getDate() - startDay.getDay())
  const lastOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0)
  const endDay = new Date(lastOfMonth)
  endDay.setDate(endDay.getDate() + (6 - endDay.getDay()))

  const days: Date[] = []
  for (const d = new Date(startDay); d <= endDay; d.setDate(d.getDate() + 1)) {
    days.push(new Date(d))
  }
  const weeks: Date[][] = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))

  const todayKey = dateKey(new Date())

  // 週ごとの帯レイアウトを描画前にまとめて計算する。前月から継続するタスクは、その週の
  // isStartがfalseになるためラベルを出せない（週単位で見ると常に「真ん中から始まる」ため）。
  // そこで、カレンダー全体（週の描画順＝上から下）の中で最初に登場したセルでだけラベルを
  // 表示するようにし、月をまたいで継続するタスクでも当月側に必ずタイトルが見えるようにする
  const labeledTaskIds = new Set<number>()
  const weekRenders: WeekRender[] = weeks.map((week) => {
    const weekStart = week[0]
    const weekEnd = week[6]

    const bars: CalendarBar[] = []
    for (const { task, start, end } of scheduledTasks) {
      if (end < weekStart || start > weekEnd) continue
      const colStart = Math.max(0, daysBetween(weekStart, start))
      const colEnd = Math.min(6, daysBetween(weekStart, end))
      bars.push({
        task,
        colStart,
        colEnd,
        isStart: start >= weekStart,
        isEnd: end <= weekEnd,
      })
    }
    const { placed, overflowByCol } = assignLanes(bars)
    const placedWithLabel = placed.map((bar) => {
      const showLabel = !labeledTaskIds.has(bar.task.task_id)
      if (showLabel) labeledTaskIds.add(bar.task.task_id)
      return { ...bar, showLabel }
    })
    return { week, placed: placedWithLabel, overflowByCol, hasOverflow: overflowByCol.some((c) => c > 0) }
  })

  if (error) return <div className="p-8 text-red-500">{error}</div>

  if (isLoading) {
    return (
      <div className="p-6 space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="前月"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-lg font-semibold min-w-[8rem] text-center">
          {viewMonth.getFullYear()}年{viewMonth.getMonth() + 1}月
        </span>
        <button
          onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="次月"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          onClick={() => {
            const now = new Date()
            setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1))
          }}
          className="px-3 py-1.5 rounded-md text-sm bg-muted text-muted-foreground hover:text-foreground transition-colors"
        >
          今日
        </button>
      </div>
      <Card>
        <CardContent className="p-2">
          <div className="grid grid-cols-7">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="text-xs font-medium text-muted-foreground text-center py-2 border-b border-border">
                {label}
              </div>
            ))}
          </div>
          {weekRenders.map(({ week, placed, overflowByCol, hasOverflow }, weekIdx) => {
            return (
              <div
                key={weekIdx}
                className="grid grid-cols-7"
                style={{
                  gridTemplateRows: `1.5rem repeat(${MAX_LANES}, 1.15rem)${hasOverflow ? " 0.9rem" : ""}`,
                }}
              >
                {week.map((day, i) => {
                  const isCurrentMonth = day.getMonth() === viewMonth.getMonth()
                  return (
                    <div
                      key={`bg-${i}`}
                      style={{ gridColumn: i + 1, gridRow: "1 / -1" }}
                      className={`border-b border-r border-border ${isCurrentMonth ? "" : "bg-muted/30"}`}
                    />
                  )
                })}
                {week.map((day, i) => {
                  const key = dateKey(day)
                  const isCurrentMonth = day.getMonth() === viewMonth.getMonth()
                  return (
                    <div
                      key={`num-${i}`}
                      style={{ gridColumn: i + 1, gridRow: 1 }}
                      className="p-1.5"
                    >
                      <span
                        className={`text-xs ${
                          key === todayKey
                            ? "inline-flex items-center justify-center h-5 w-5 rounded-full bg-primary text-primary-foreground font-semibold"
                            : isCurrentMonth
                              ? "text-foreground"
                              : "text-muted-foreground"
                        }`}
                      >
                        {day.getDate()}
                      </span>
                    </div>
                  )
                })}
                {placed.map(({ task, colStart, colEnd, isStart, isEnd, lane, showLabel }) => {
                  const statusConfig = statusMap.get(task.status)
                  const colorClasses = statusConfig ? getColorClasses(statusConfig.color) : null
                  return (
                    <button
                      key={task.task_id}
                      onClick={() => openTask(task.task_id)}
                      style={{ gridColumn: `${colStart + 1} / ${colEnd + 2}`, gridRow: lane + 2 }}
                      className={`min-w-0 text-left truncate text-[10px] font-medium px-1.5 h-4 mx-px ${
                        colorClasses?.badgeClass ?? "bg-muted text-muted-foreground"
                      } ${isStart ? "rounded-l" : ""} ${isEnd ? "rounded-r" : ""} ${
                        statusConfig?.is_done ? "opacity-60 line-through" : ""
                      }`}
                      title={task.title}
                    >
                      {showLabel ? task.title : " "}
                    </button>
                  )
                })}
                {hasOverflow &&
                  week.map((_, i) =>
                    overflowByCol[i] > 0 ? (
                      <div
                        key={`overflow-${i}`}
                        style={{ gridColumn: i + 1, gridRow: MAX_LANES + 2 }}
                        className="text-[10px] text-muted-foreground px-1.5"
                      >
                        +{overflowByCol[i]}件
                      </div>
                    ) : null
                  )}
              </div>
            )
          })}
        </CardContent>
      </Card>
      <TaskDialog taskId={openTaskId} onClose={() => openTask(null)} onUpdated={fetchTasks} />
    </div>
  )
}
