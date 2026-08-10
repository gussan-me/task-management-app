"use client"

import { useEffect, useState } from "react"
import { Search, Plus, X, Pencil } from "lucide-react"
import { useTaskFilters } from "@/components/task-filters-provider"
import { useStatuses } from "@/components/statuses-provider"
import { useEpics } from "@/components/epics-provider"
import { useTags } from "@/components/tags-provider"
import { useSidebar } from "@/components/sidebar-provider"
import { useTasksRefresh } from "@/components/tasks-refresh-provider"
import { getColorClasses, STATUS_COLORS, STATUS_COLOR_CLASSES, type StatusColor } from "@/lib/status-colors"
import { useToast } from "@/components/toast-provider"
import { Checkbox } from "@/components/ui/checkbox"
import { EditUserDialog } from "@/components/EditUserDialog"
import { EditEpicDialog } from "@/components/EditEpicDialog"
import { EditTagDialog } from "@/components/EditTagDialog"
import type { AppUser, KanbanTask, Epic, Tag } from "@/types"

function UserRow({
  user,
  checked,
  onToggle,
  onEdit,
  onDelete,
  showDelete,
}: {
  user: AppUser
  checked: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
  showDelete: boolean
}) {
  return (
    <div className="group flex items-center gap-2 rounded-md text-sm px-2.5 py-1.5 hover:bg-muted transition-colors">
      <Checkbox checked={checked} onCheckedChange={onToggle} className="shrink-0" />
      <button onClick={onToggle} className="flex-1 text-left min-w-0 truncate text-muted-foreground">
        {user.display_name ?? user.email}
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onEdit()
        }}
        className="opacity-0 group-hover:opacity-100 shrink-0"
        aria-label="ユーザーを編集"
      >
        <Pencil className="h-3 w-3" />
      </button>
      {showDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
          className="opacity-0 group-hover:opacity-100 shrink-0"
          aria-label="ユーザーを削除"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

function AddUserForm({ onCreated }: { onCreated: () => void }) {
  const { showError } = useToast()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [saving, setSaving] = useState(false)

  function reset() {
    setOpen(false)
    setEmail("")
    setDisplayName("")
  }

  async function handleCreate() {
    if (!email.trim() || !displayName.trim()) return
    setSaving(true)
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), display_name: displayName.trim() }),
      })
      if (res.ok) {
        onCreated()
        reset()
      } else {
        showError("ユーザーの作成に失敗しました")
      }
    } catch (err) {
      console.error("ユーザー作成エラー", err)
      showError("ユーザーの作成に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 w-full px-2.5 py-1.5 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      >
        <Plus className="h-3.5 w-3.5" />
        ユーザーを追加
      </button>
    )
  }

  return (
    <div className="space-y-2 px-2.5 py-2 rounded-md border border-border">
      <input
        autoFocus
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="表示名"
        maxLength={100}
        className="w-full px-2 py-1 rounded text-sm bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="メールアドレス"
        className="w-full px-2 py-1 rounded text-sm bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <div className="flex gap-2">
        <button
          onClick={handleCreate}
          disabled={saving || !email.trim() || !displayName.trim()}
          className="text-xs px-2 py-1 rounded bg-primary text-primary-foreground disabled:opacity-50"
        >
          追加
        </button>
        <button onClick={reset} className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">
          キャンセル
        </button>
      </div>
    </div>
  )
}

function EpicRow({
  epic,
  active,
  onSelect,
  onEdit,
  onDelete,
}: {
  epic: Epic
  active: boolean
  onSelect: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div
      className={`group flex items-center gap-1.5 rounded-md text-sm transition-colors ${
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <button onClick={onSelect} className="flex-1 flex items-center gap-1.5 text-left px-2.5 py-1.5 min-w-0">
        <span className={`h-2 w-2 rounded-full shrink-0 ${getColorClasses(epic.color).swatchClass}`} />
        <span className="truncate">{epic.label}</span>
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onEdit()
        }}
        className="opacity-0 group-hover:opacity-100 shrink-0"
        aria-label="エピックを編集"
      >
        <Pencil className="h-3 w-3" />
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="opacity-0 group-hover:opacity-100 pr-2 shrink-0"
        aria-label="エピックを削除"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  )
}

function AddEpicForm({ onCreated }: { onCreated: () => void }) {
  const { showError } = useToast()
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState("")
  const [color, setColor] = useState<StatusColor>("slate")
  const [saving, setSaving] = useState(false)

  function reset() {
    setOpen(false)
    setLabel("")
    setColor("slate")
  }

  async function handleCreate() {
    if (!label.trim()) return
    setSaving(true)
    try {
      const res = await fetch("/api/epics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, color }),
      })
      if (res.ok) {
        onCreated()
        reset()
      } else {
        showError("エピックの作成に失敗しました")
      }
    } catch (err) {
      console.error("エピック作成エラー", err)
      showError("エピックの作成に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 w-full px-2.5 py-1.5 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      >
        <Plus className="h-3.5 w-3.5" />
        エピックを追加
      </button>
    )
  }

  return (
    <div className="space-y-2 px-2.5 py-2 rounded-md border border-border">
      <input
        autoFocus
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="ラベル"
        maxLength={100}
        className="w-full px-2 py-1 rounded text-sm bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <div className="flex flex-wrap gap-1.5">
        {STATUS_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            className={`h-5 w-5 rounded-full ${STATUS_COLOR_CLASSES[c].swatchClass} ${
              color === c ? "ring-2 ring-offset-1 ring-ring" : ""
            }`}
            aria-label={c}
          />
        ))}
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleCreate}
          disabled={saving || !label.trim()}
          className="text-xs px-2 py-1 rounded bg-primary text-primary-foreground disabled:opacity-50"
        >
          追加
        </button>
        <button onClick={reset} className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">
          キャンセル
        </button>
      </div>
    </div>
  )
}

function TagRow({
  tag,
  active,
  onSelect,
  onEdit,
  onDelete,
}: {
  tag: Tag
  active: boolean
  onSelect: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div
      className={`group flex items-center gap-1.5 rounded-md text-sm transition-colors ${
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <button onClick={onSelect} className="flex-1 flex items-center gap-1.5 text-left px-2.5 py-1.5 min-w-0">
        <span className={`h-2 w-2 rounded-full shrink-0 ${getColorClasses(tag.color).swatchClass}`} />
        <span className="truncate">{tag.label}</span>
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onEdit()
        }}
        className="opacity-0 group-hover:opacity-100 shrink-0"
        aria-label="タグを編集"
      >
        <Pencil className="h-3 w-3" />
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="opacity-0 group-hover:opacity-100 pr-2 shrink-0"
        aria-label="タグを削除"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  )
}

function AddTagForm({ onCreated }: { onCreated: () => void }) {
  const { showError } = useToast()
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState("")
  const [color, setColor] = useState<StatusColor>("slate")
  const [saving, setSaving] = useState(false)

  function reset() {
    setOpen(false)
    setLabel("")
    setColor("slate")
  }

  async function handleCreate() {
    if (!label.trim()) return
    setSaving(true)
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, color }),
      })
      if (res.ok) {
        onCreated()
        reset()
      } else {
        showError("タグの作成に失敗しました")
      }
    } catch (err) {
      console.error("タグ作成エラー", err)
      showError("タグの作成に失敗しました")
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 w-full px-2.5 py-1.5 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      >
        <Plus className="h-3.5 w-3.5" />
        タグを追加
      </button>
    )
  }

  return (
    <div className="space-y-2 px-2.5 py-2 rounded-md border border-border">
      <input
        autoFocus
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="ラベル"
        maxLength={100}
        className="w-full px-2 py-1 rounded text-sm bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-ring"
      />
      <div className="flex flex-wrap gap-1.5">
        {STATUS_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            className={`h-5 w-5 rounded-full ${STATUS_COLOR_CLASSES[c].swatchClass} ${
              color === c ? "ring-2 ring-offset-1 ring-ring" : ""
            }`}
            aria-label={c}
          />
        ))}
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleCreate}
          disabled={saving || !label.trim()}
          className="text-xs px-2 py-1 rounded bg-primary text-primary-foreground disabled:opacity-50"
        >
          追加
        </button>
        <button onClick={reset} className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">
          キャンセル
        </button>
      </div>
    </div>
  )
}

export function Sidebar() {
  const { showError } = useToast()
  const { isOpen } = useSidebar()
  const {
    search,
    setSearch,
    assigneeFilters,
    toggleAssigneeFilter,
    epicFilter,
    setEpicFilter,
    tagFilter,
    setTagFilter,
    hideCompleted,
    setHideCompleted,
  } = useTaskFilters()
  const { statuses } = useStatuses()
  const { epics, refetch: refetchEpics } = useEpics()
  const { tags, refetch: refetchTags } = useTags()
  const { version } = useTasksRefresh()
  const [users, setUsers] = useState<AppUser[]>([])
  const [tasks, setTasks] = useState<KanbanTask[]>([])
  const [myUserId, setMyUserId] = useState<string | null>(null)
  const [editingUser, setEditingUser] = useState<AppUser | null>(null)
  const [editingEpic, setEditingEpic] = useState<Epic | null>(null)
  const [editingTag, setEditingTag] = useState<Tag | null>(null)

  const refetchUsers = () =>
    fetch("/api/users")
      .then((r) => r.json())
      .then(setUsers)
      .catch(() => {})

  useEffect(() => {
    refetchUsers()
    fetch("/api/me")
      .then((r) => r.json())
      .then((data) => setMyUserId(data.user_id ?? null))
      .catch(() => {})
  }, [version])

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch")
        return r.json()
      })
      .then(setTasks)
      .catch((err) => {
        console.error("タスク取得エラー", err)
      })
  }, [version])

  const selectedUsers = assigneeFilters
    .map((email) => users.find((u) => u.email === email))
    .filter((u): u is AppUser => Boolean(u))

  const summaryTasks =
    selectedUsers.length === 0
      ? tasks
      : tasks.filter((t) => selectedUsers.some((u) => t.assignee === u.email || t.assignee === u.display_name))

  const statusCounts = statuses.map((s) => ({
    status: s,
    count: summaryTasks.filter((t) => t.status === s.status_id).length,
  }))
  const doneCount = summaryTasks.filter((t) => statuses.find((s) => s.status_id === t.status)?.is_done).length
  const completionRate = summaryTasks.length > 0 ? Math.round((doneCount / summaryTasks.length) * 100) : 0

  async function handleDeleteEpic(epicId: string) {
    const label = epics.find((e) => e.epic_id === epicId)?.label ?? epicId
    if (!window.confirm(`「${label}」を削除しますか？この操作は元に戻せません。`)) return
    try {
      const res = await fetch(`/api/epics/${epicId}`, { method: "DELETE" })
      if (res.ok) {
        if (epicFilter === epicId) setEpicFilter(null)
        refetchEpics()
      } else {
        showError("エピックの削除に失敗しました")
      }
    } catch (err) {
      console.error("エピック削除エラー", err)
      showError("エピックの削除に失敗しました")
    }
  }

  async function handleDeleteTag(tagId: string) {
    const label = tags.find((t) => t.tag_id === tagId)?.label ?? tagId
    if (!window.confirm(`「${label}」を削除しますか？この操作は元に戻せません。`)) return
    try {
      const res = await fetch(`/api/tags/${tagId}`, { method: "DELETE" })
      if (res.ok) {
        if (tagFilter === tagId) setTagFilter(null)
        refetchTags()
      } else {
        showError("タグの削除に失敗しました")
      }
    } catch (err) {
      console.error("タグ削除エラー", err)
      showError("タグの削除に失敗しました")
    }
  }

  async function handleDeleteUser(userId: string) {
    const target = users.find((u) => u.user_id === userId)
    const displayName = target?.display_name ?? target?.email ?? userId
    if (!window.confirm(`「${displayName}」を削除しますか？この操作は元に戻せません。`)) return
    try {
      const res = await fetch(`/api/users/${userId}`, { method: "DELETE" })
      if (res.ok) {
        if (target?.email && assigneeFilters.includes(target.email)) toggleAssigneeFilter(target.email)
        refetchUsers()
      } else {
        showError("ユーザーの削除に失敗しました")
      }
    } catch (err) {
      console.error("ユーザー削除エラー", err)
      showError("ユーザーの削除に失敗しました")
    }
  }

  if (!isOpen) return null

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-card/50 p-4 space-y-6 min-h-[calc(100vh-3.5rem)] overflow-y-auto">
      <div>
        <h3 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-2">検索</h3>
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="タイトルで検索"
            className="w-full pl-7 pr-2 py-1.5 rounded-md text-sm bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      </div>


      <div>
        <h3 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-2">担当者で絞り込み</h3>
        <div className="space-y-0.5">
          {users.map((u) => (
            <UserRow
              key={u.user_id}
              user={u}
              checked={assigneeFilters.includes(u.email)}
              onToggle={() => toggleAssigneeFilter(u.email)}
              onEdit={() => setEditingUser(u)}
              onDelete={() => handleDeleteUser(u.user_id)}
              showDelete={u.user_id !== myUserId}
            />
          ))}
          <AddUserForm onCreated={refetchUsers} />
        </div>
      </div>

      {editingUser && (
        <EditUserDialog
          user={editingUser}
          open={!!editingUser}
          onOpenChange={(open) => {
            if (!open) setEditingUser(null)
          }}
          onSaved={refetchUsers}
        />
      )}

      <div>
        <h3 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-2">エピックで絞り込み</h3>
        <div className="space-y-0.5">
          {epics.map((epic) => (
            <EpicRow
              key={epic.epic_id}
              epic={epic}
              active={epicFilter === epic.epic_id}
              onSelect={() => setEpicFilter(epicFilter === epic.epic_id ? null : epic.epic_id)}
              onEdit={() => setEditingEpic(epic)}
              onDelete={() => handleDeleteEpic(epic.epic_id)}
            />
          ))}
          <AddEpicForm onCreated={refetchEpics} />
        </div>
      </div>

      {editingEpic && (
        <EditEpicDialog
          epic={editingEpic}
          open={!!editingEpic}
          onOpenChange={(open) => {
            if (!open) setEditingEpic(null)
          }}
          onSaved={refetchEpics}
        />
      )}

      <div>
        <h3 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-2">タグで絞り込み</h3>
        <div className="space-y-0.5">
          {tags.map((tag) => (
            <TagRow
              key={tag.tag_id}
              tag={tag}
              active={tagFilter === tag.tag_id}
              onSelect={() => setTagFilter(tagFilter === tag.tag_id ? null : tag.tag_id)}
              onEdit={() => setEditingTag(tag)}
              onDelete={() => handleDeleteTag(tag.tag_id)}
            />
          ))}
          <AddTagForm onCreated={refetchTags} />
        </div>
      </div>

      {editingTag && (
        <EditTagDialog
          tag={editingTag}
          open={!!editingTag}
          onOpenChange={(open) => {
            if (!open) setEditingTag(null)
          }}
          onSaved={refetchTags}
        />
      )}

      <div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <Checkbox checked={hideCompleted} onCheckedChange={(v) => setHideCompleted(Boolean(v))} />
          完了タスクを非表示
        </label>
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-2">進捗サマリ</h3>
        <div className="text-sm mb-2">
          <span className="font-bold text-primary">{completionRate}%</span>
          <span className="text-muted-foreground"> 完了（{summaryTasks.length}件中{doneCount}件）</span>
        </div>
        <div className="space-y-1">
          {statusCounts.map(({ status, count }) => (
            <div key={status.status_id} className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className={`h-2 w-2 rounded-full ${getColorClasses(status.color).swatchClass}`} />
                {status.label}
              </span>
              <span className="tabular-nums">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
