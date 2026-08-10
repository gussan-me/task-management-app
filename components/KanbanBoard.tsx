"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { KanbanColumn } from "./KanbanColumn"
import { KanbanCard } from "./KanbanCard"
import { AddStatusColumn } from "./AddStatusColumn"
import { AddTaskCard } from "./AddTaskCard"
import { TaskDialog } from "./TaskDialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useStatuses } from "@/components/statuses-provider"
import { useTaskFilters } from "@/components/task-filters-provider"
import { useTasksRefresh } from "@/components/tasks-refresh-provider"
import { withTaskParam } from "@/lib/url-params"
import type { AppUser, KanbanTask } from "@/types"

export function KanbanBoard() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { statuses, isLoading: statusesLoading, refetch: refetchStatuses } = useStatuses()
  const { search, assigneeFilters, epicFilter, tagFilter, hideCompleted } = useTaskFilters()
  const { version, bump } = useTasksRefresh()
  const [tasks, setTasks] = useState<KanbanTask[]>([])
  const [users, setUsers] = useState<AppUser[]>([])
  const [activeTask, setActiveTask] = useState<KanbanTask | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const taskParam = searchParams.get("task")
  const openTaskId = taskParam ? Number(taskParam) : null

  function openTask(id: number | null) {
    router.replace(`${pathname}?${withTaskParam(searchParams, id)}`, { scroll: false })
  }

  useEffect(() => {
    fetch("/api/users")
      .then((r) => r.json())
      .then(setUsers)
      .catch(() => {})
  }, [])

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks")
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setTasks(data)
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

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

  const getTasksByStatus = (status: string) =>
    visibleTasks.filter((t) => t.status === status).sort((a, b) => a.sort_order - b.sort_order)

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.task_id === Number(event.active.id))
    setActiveTask(task ?? null)
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event
    if (!over) return

    const activeId = Number(active.id)
    const overId = String(over.id)

    const activeTask = tasks.find((t) => t.task_id === activeId)
    if (!activeTask) return

    const overColumn = statuses.find((s) => s.status_id === overId)
    if (overColumn && activeTask.status !== overColumn.status_id) {
      setTasks((prev) =>
        prev.map((t) =>
          t.task_id === activeId ? { ...t, status: overColumn.status_id } : t
        )
      )
      return
    }

    const overTask = tasks.find((t) => t.task_id === Number(overId))
    if (overTask && activeTask.status !== overTask.status) {
      setTasks((prev) =>
        prev.map((t) =>
          t.task_id === activeId ? { ...t, status: overTask.status } : t
        )
      )
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null)
    const { active, over } = event
    if (!over) return

    const activeId = Number(active.id)
    const overId = String(over.id)

    const task = tasks.find((t) => t.task_id === activeId)
    if (!task) return

    let targetStatus = task.status
    const overColumn = statuses.find((s) => s.status_id === overId)
    if (overColumn) {
      targetStatus = overColumn.status_id
    } else {
      const overTask = tasks.find((t) => t.task_id === Number(overId))
      if (overTask) targetStatus = overTask.status
    }

    const columnTasks = tasks
      .filter((t) => t.status === targetStatus && t.task_id !== activeId)
      .sort((a, b) => a.sort_order - b.sort_order)

    const overTask = tasks.find((t) => t.task_id === Number(overId))
    let insertIndex = columnTasks.length
    if (overTask && overTask.status === targetStatus) {
      insertIndex = columnTasks.findIndex((t) => t.task_id === overTask.task_id)
      if (insertIndex === -1) insertIndex = columnTasks.length
    }

    columnTasks.splice(insertIndex, 0, { ...task, status: targetStatus })

    const updates = columnTasks.map((t, i) => ({
      task_id: t.task_id,
      sort_order: (i + 1) * 10,
      status: targetStatus,
    }))

    setTasks((prev) => {
      const others = prev.filter(
        (t) => !updates.find((u) => u.task_id === t.task_id)
      )
      const updated = updates.map((u) => {
        const existing = prev.find((t) => t.task_id === u.task_id)!
        return { ...existing, sort_order: u.sort_order, status: u.status }
      })
      return [...others, ...updated]
    })

    try {
      await fetch("/api/tasks/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      })
      bump()
    } catch (err) {
      console.error("並び替え保存エラー", err)
      fetchTasks()
    }
  }

  if (error) return <div className="p-8 text-red-500">{error}</div>

  if (isLoading || statusesLoading) {
    return (
      <div className="flex gap-4 p-6 overflow-x-auto min-h-[calc(100vh-3.5rem)]">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex flex-col w-80 min-w-[320px] rounded-lg bg-muted/40 dark:bg-muted/20 border border-border p-3 gap-2"
          >
            <Skeleton className="h-5 w-24 mb-2" />
            <Skeleton className="h-20 w-full rounded-md" />
            <Skeleton className="h-20 w-full rounded-md" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 p-6 overflow-x-auto min-h-[calc(100vh-3.5rem)]">
          {statuses.map((status) => {
            const columnTasks = getTasksByStatus(status.status_id)
            return (
              <KanbanColumn key={status.status_id} status={status} count={columnTasks.length}>
                <SortableContext
                  items={columnTasks.map((t) => t.task_id)}
                  strategy={verticalListSortingStrategy}
                >
                  {columnTasks.map((task) => (
                    <KanbanCard
                      key={task.task_id}
                      task={task}
                      isDone={statusMap.get(task.status)?.is_done ?? false}
                      onOpen={() => openTask(task.task_id)}
                      onDeleted={() => {
                        fetchTasks()
                        bump()
                      }}
                    />
                  ))}
                </SortableContext>
                <AddTaskCard
                  status={status.status_id}
                  onCreated={() => {
                    fetchTasks()
                    bump()
                  }}
                />
              </KanbanColumn>
            )
          })}
          <AddStatusColumn onCreated={refetchStatuses} />
        </div>
        <DragOverlay>
          {activeTask ? (
            <KanbanCard
              task={activeTask}
              isDone={statusMap.get(activeTask.status)?.is_done ?? false}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>
      <TaskDialog
        taskId={openTaskId}
        onClose={() => openTask(null)}
        onUpdated={() => {
          fetchTasks()
          bump()
        }}
      />
    </div>
  )
}
