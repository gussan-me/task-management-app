"use client"

import { Dialog, DialogContent } from "@/components/ui/dialog"
import { TaskDetailContent } from "@/components/TaskDetailContent"

interface TaskDialogProps {
  taskId: number | null
  onClose: () => void
  onUpdated: () => void
}

export function TaskDialog({ taskId, onClose, onUpdated }: TaskDialogProps) {
  function handleOpenChange(open: boolean) {
    if (!open) onClose()
  }

  return (
    <Dialog open={taskId !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <TaskDetailContent taskId={taskId} onUpdated={onUpdated} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}
