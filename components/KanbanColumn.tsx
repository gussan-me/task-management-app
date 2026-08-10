"use client"

import { useState } from "react"
import { useDroppable } from "@dnd-kit/core"
import type { ReactNode } from "react"
import { MoreVertical, ChevronLeft, ChevronRight } from "lucide-react"
import type { TaskStatusOption } from "@/types"
import { useStatuses } from "@/components/statuses-provider"
import { getColorClasses, getStatusIcon } from "@/lib/status-colors"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { EditStatusDialog } from "@/components/EditStatusDialog"

interface KanbanColumnProps {
  status: TaskStatusOption
  count: number
  children: ReactNode
}

export function KanbanColumn({ status, count, children }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status.status_id })
  const { statuses, refetch, swapAdjacent } = useStatuses()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const colorClasses = getColorClasses(status.color)
  const Icon = getStatusIcon(statuses, status.status_id)
  const columnIndex = statuses.findIndex((s) => s.status_id === status.status_id)
  const isFirst = columnIndex === 0
  const isLast = columnIndex === statuses.length - 1
  const overWipLimit = status.wip_limit !== null && count > status.wip_limit

  async function handleMove(direction: "left" | "right") {
    const swapIdx = direction === "left" ? columnIndex - 1 : columnIndex + 1
    if (swapIdx < 0 || swapIdx >= statuses.length) return
    const otherId = statuses[swapIdx].status_id

    swapAdjacent(status.status_id, otherId)
    try {
      await fetch(`/api/statuses/${status.status_id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direction }),
      })
    } catch (err) {
      console.error("ステータス並び替えエラー", err)
      await refetch()
    }
  }

  async function handleDelete() {
    if (!window.confirm(`「${status.label}」列を削除しますか？この操作は元に戻せません。`)) return
    setDeleteError(null)
    try {
      const res = await fetch(`/api/statuses/${status.status_id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setDeleteError(data.error ?? "削除に失敗しました")
        return
      }
      await refetch()
    } catch (err) {
      console.error("ステータス削除エラー", err)
      setDeleteError("削除に失敗しました")
    }
  }

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col w-80 min-w-[320px] rounded-lg bg-muted/40 dark:bg-muted/20 border transition-colors ${
        isOver ? "border-primary/50 bg-primary/5" : overWipLimit ? "border-destructive/60" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="flex items-center gap-1.5 font-semibold text-sm">
          <Icon className={`h-3.5 w-3.5 ${colorClasses.dotClass}`} />
          {status.label}
        </h2>
        <div className="flex items-center gap-1">
          <span
            className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
              overWipLimit
                ? "text-destructive-foreground bg-destructive font-semibold"
                : "text-muted-foreground bg-muted"
            }`}
            title={status.wip_limit !== null ? `WIP制限: ${status.wip_limit}` : undefined}
          >
            {status.wip_limit !== null ? `${count} / ${status.wip_limit}` : count}
          </span>
          <button
            onClick={() => handleMove("left")}
            disabled={isFirst}
            className="text-muted-foreground hover:text-foreground rounded p-0.5 disabled:opacity-30 disabled:pointer-events-none"
            aria-label="列を左に移動"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => handleMove("right")}
            disabled={isLast}
            className="text-muted-foreground hover:text-foreground rounded p-0.5 disabled:opacity-30 disabled:pointer-events-none"
            aria-label="列を右に移動"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="text-muted-foreground hover:text-foreground rounded p-0.5" aria-label="列の操作">
                <MoreVertical className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setEditOpen(true)}>編集</DropdownMenuItem>
              <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                削除
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {deleteError && (
        <p className="px-4 py-2 text-xs text-destructive bg-destructive/10 border-b border-border">
          {deleteError}
        </p>
      )}
      <div className="flex flex-col gap-2 p-3 flex-1 overflow-y-auto">{children}</div>

      <EditStatusDialog status={status} open={editOpen} onOpenChange={setEditOpen} onSaved={refetch} />
    </div>
  )
}
