"use client"

import { useEffect, useState } from "react"
import type { Tag } from "@/types"
import { STATUS_COLORS, STATUS_COLOR_CLASSES, type StatusColor } from "@/lib/status-colors"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface EditTagDialogProps {
  tag: Tag
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function EditTagDialog({ tag, open, onOpenChange, onSaved }: EditTagDialogProps) {
  const [label, setLabel] = useState(tag.label)
  const [color, setColor] = useState<StatusColor>(tag.color as StatusColor)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setLabel(tag.label)
      setColor(tag.color as StatusColor)
      setError(null)
    }
  }, [open, tag])

  async function handleSave() {
    if (!label.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/tags/${tag.tag_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, color }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? "保存に失敗しました")
        return
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      console.error("タグ更新エラー", err)
      setError("保存に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>タグを編集</DialogTitle>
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
