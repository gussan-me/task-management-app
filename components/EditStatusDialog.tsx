"use client"

import { useEffect, useState } from "react"
import type { TaskStatusOption } from "@/types"
import { STATUS_COLORS, STATUS_COLOR_CLASSES, type StatusColor } from "@/lib/status-colors"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"

interface EditStatusDialogProps {
  status: TaskStatusOption
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function EditStatusDialog({ status, open, onOpenChange, onSaved }: EditStatusDialogProps) {
  const [label, setLabel] = useState(status.label)
  const [color, setColor] = useState<StatusColor>(status.color as StatusColor)
  const [isDone, setIsDone] = useState(status.is_done)
  const [wipLimit, setWipLimit] = useState(status.wip_limit !== null ? String(status.wip_limit) : "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setLabel(status.label)
      setColor(status.color as StatusColor)
      setIsDone(status.is_done)
      setWipLimit(status.wip_limit !== null ? String(status.wip_limit) : "")
      setError(null)
    }
  }, [open, status])

  async function handleSave() {
    if (!label.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/statuses/${status.status_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, color, is_done: isDone, wip_limit: wipLimit.trim() ? Number(wipLimit) : null }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? "保存に失敗しました")
        return
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      console.error("ステータス更新エラー", err)
      setError("保存に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>ステータスを編集</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">ラベル</label>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={100} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">色</label>
            <div className="flex flex-wrap gap-2">
              {STATUS_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full ${STATUS_COLOR_CLASSES[c].swatchClass} ${
                    color === c ? "ring-2 ring-offset-2 ring-ring" : ""
                  }`}
                  aria-label={c}
                />
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isDone} onCheckedChange={(v) => setIsDone(v === true)} />
            完了として扱う（進捗率の計算に反映されます）
          </label>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">WIP制限（空欄で制限なし）</label>
            <Input
              type="number"
              min={1}
              value={wipLimit}
              onChange={(e) => setWipLimit(e.target.value)}
              placeholder="制限なし"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button onClick={handleSave} disabled={saving || !label.trim()}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
