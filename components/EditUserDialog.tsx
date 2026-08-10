"use client"

import { useEffect, useState } from "react"
import type { AppUser } from "@/types"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface EditUserDialogProps {
  user: AppUser
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function EditUserDialog({ user, open, onOpenChange, onSaved }: EditUserDialogProps) {
  const [displayName, setDisplayName] = useState(user.display_name ?? "")
  const [email, setEmail] = useState(user.email)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setDisplayName(user.display_name ?? "")
      setEmail(user.email)
      setError(null)
    }
  }, [open, user])

  async function handleSave() {
    if (!displayName.trim() || !email.trim()) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/users/${user.user_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: displayName, email }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(
          res.status === 409
            ? "このメールアドレスは既に使用されています"
            : (data.error ?? "保存に失敗しました")
        )
        return
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      console.error("ユーザー更新エラー", err)
      setError("保存に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>ユーザーを編集</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">表示名</label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={100} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">メールアドレス</label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button onClick={handleSave} disabled={saving || !displayName.trim() || !email.trim()}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
