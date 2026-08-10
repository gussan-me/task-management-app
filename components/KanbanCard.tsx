"use client"

import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Flame, Milestone, Trash2 } from "lucide-react"
import type { KanbanTask } from "@/types"
import { Avatar } from "@/components/ui/avatar"
import { useEpics } from "@/components/epics-provider"
import { useTags } from "@/components/tags-provider"
import { useToast } from "@/components/toast-provider"
import { getColorClasses } from "@/lib/status-colors"
import { isOverdue } from "@/lib/utils"
import { getPriorityConfig } from "@/lib/priority"

interface KanbanCardProps {
  task: KanbanTask
  isDone: boolean
  onOpen?: () => void
  onDeleted?: () => void
  isOverlay?: boolean
}

export function KanbanCard({ task, isDone, onOpen, onDeleted, isOverlay }: KanbanCardProps) {
  const { showError } = useToast()
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.task_id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const progressPercent = Math.round(task.progress_rate * 100)
  const overdue = isOverdue(task.end_date, isDone)
  const { epics } = useEpics()
  const epic = task.epic_id ? epics.find((e) => e.epic_id === task.epic_id) : undefined
  const { tags } = useTags()
  const taskTags = tags.filter((t) => task.tag_ids.includes(t.tag_id))
  const priorityConfig = getPriorityConfig(task.priority)
  const PriorityIcon = priorityConfig?.icon

  async function handleDelete(e: React.MouseEvent) {
    e.stopPropagation()
    if (!window.confirm(`「${task.title}」を削除しますか？この操作は元に戻せません。`)) return
    try {
      const res = await fetch(`/api/tasks/${task.task_id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete")
      onDeleted?.()
    } catch (err) {
      console.error("タスク削除エラー", err)
      showError("タスクの削除に失敗しました")
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onOpen?.()}
      className={`group relative rounded-md border border-border bg-card p-3 shadow-sm cursor-grab active:cursor-grabbing transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:border-foreground/15 ${
        isOverlay ? "shadow-lg ring-2 ring-primary/20" : ""
      }`}
    >
      {!isOverlay && (
        <button
          onClick={handleDelete}
          className="absolute top-1.5 right-1.5 z-10 p-1 rounded opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-muted transition-opacity"
          aria-label="タスクを削除"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
      {(epic || taskTags.length > 0 || task.parent_title) && (
        <div className="flex flex-wrap gap-1 mb-1.5">
          {task.parent_title && (
            <span className="inline-block text-[10px] font-semibold rounded px-1.5 py-0.5 border border-dashed border-muted-foreground/40 text-muted-foreground">
              ↳ {task.parent_title}
            </span>
          )}
          {epic && (
            <span
              className={`inline-block text-[10px] font-semibold rounded px-1.5 py-0.5 ${getColorClasses(epic.color).badgeClass}`}
            >
              {epic.label}
            </span>
          )}
          {taskTags.map((tag) => (
            <span
              key={tag.tag_id}
              className={`inline-block text-[10px] font-semibold rounded px-1.5 py-0.5 ${getColorClasses(tag.color).badgeClass}`}
            >
              {tag.label}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center gap-1 font-medium text-sm mb-2.5 group-hover:text-primary transition-colors">
        {task.is_milestone && <Milestone className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />}
        {PriorityIcon && <PriorityIcon className={`h-3.5 w-3.5 shrink-0 ${priorityConfig.colorClass}`} />}
        <span>{task.title}</span>
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Avatar name={task.assignee} />
          <span className="truncate">{task.assignee ?? "未割当"}</span>
        </span>
        {task.end_date && (
          <span
            className={`inline-flex items-center gap-1 shrink-0 ${
              overdue ? "text-red-600 dark:text-red-400 font-medium" : ""
            }`}
          >
            {overdue && <Flame className="h-3 w-3" />}
            〜{task.end_date}
          </span>
        )}
      </div>
      {task.subtask_total > 0 && (
        <div className="mt-2.5">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-muted-foreground">
              {task.subtask_done}/{task.subtask_total}
            </span>
            <span className="font-medium">{progressPercent}%</span>
          </div>
          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
