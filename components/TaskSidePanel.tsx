"use client"

import { X } from "lucide-react"
import { TaskDetailContent } from "@/components/TaskDetailContent"

interface TaskSidePanelProps {
  taskId: number | null
  onClose: () => void
  onUpdated: () => void
}

export function TaskSidePanel({ taskId, onClose, onUpdated }: TaskSidePanelProps) {
  if (taskId === null) return null

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 w-[480px] max-w-full border-l border-border bg-card shadow-xl overflow-y-auto z-50 p-6">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="閉じる"
        >
          <X className="h-4 w-4" />
        </button>
        <TaskDetailContent taskId={taskId} onUpdated={onUpdated} onClose={onClose} />
      </aside>
    </>
  )
}
