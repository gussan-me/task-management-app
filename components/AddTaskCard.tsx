"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface AddTaskCardProps {
  status: string
  onCreated: () => void
}

export function AddTaskCard({ status, onCreated }: AddTaskCardProps) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setOpen(false)
    setTitle("")
    setError(null)
  }

  async function handleCreate() {
    if (!title.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, status }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? "作成に失敗しました")
        return
      }
      onCreated()
      reset()
    } catch (err) {
      console.error("タスク作成エラー", err)
      setError("作成に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 w-full rounded-md border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors px-3 py-2 text-sm"
      >
        <Plus className="h-3.5 w-3.5" />
        タスクを追加
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-2 w-full rounded-md border border-border bg-card p-3">
      <Input
        autoFocus
        placeholder="タスク名"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleCreate()
          if (e.key === "Escape") reset()
        }}
        maxLength={200}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button size="sm" onClick={handleCreate} disabled={saving || !title.trim()}>
          追加
        </Button>
        <Button size="sm" variant="secondary" onClick={reset}>
          キャンセル
        </Button>
      </div>
    </div>
  )
}
