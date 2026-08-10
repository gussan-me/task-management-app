"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { STATUS_COLORS, STATUS_COLOR_CLASSES, type StatusColor } from "@/lib/status-colors"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"

interface AddStatusColumnProps {
  onCreated: () => void
}

export function AddStatusColumn({ onCreated }: AddStatusColumnProps) {
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState("")
  const [color, setColor] = useState<StatusColor>("slate")
  const [isDone, setIsDone] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setOpen(false)
    setLabel("")
    setColor("slate")
    setIsDone(false)
    setError(null)
  }

  async function handleCreate() {
    if (!label.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch("/api/statuses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, color, is_done: isDone }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? "作成に失敗しました")
        return
      }
      onCreated()
      reset()
    } catch (err) {
      console.error("ステータス作成エラー", err)
      setError("作成に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 w-80 min-w-[320px] h-fit rounded-lg border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors px-4 py-3 text-sm"
      >
        <Plus className="h-4 w-4" />
        ステータスを追加
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-3 w-80 min-w-[320px] h-fit rounded-lg border border-border bg-card p-4">
      <Input
        autoFocus
        placeholder="ラベル"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        maxLength={100}
      />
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
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={isDone} onCheckedChange={(v) => setIsDone(v === true)} />
        完了として扱う
      </label>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button size="sm" onClick={handleCreate} disabled={saving || !label.trim()}>
          追加
        </Button>
        <Button size="sm" variant="secondary" onClick={reset}>
          キャンセル
        </Button>
      </div>
    </div>
  )
}
