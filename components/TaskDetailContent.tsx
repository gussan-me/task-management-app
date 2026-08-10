"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { Pencil, Trash2, X, Check, Flame, ChevronDown, ChevronUp, Link2Off, Plus, Milestone, GitBranch } from "lucide-react"
import type { TaskDetail, AppUser, TaskComment, ChecklistItem, TimeEntry } from "@/types"
import { useStatuses } from "@/components/statuses-provider"
import { useEpics } from "@/components/epics-provider"
import { useTags } from "@/components/tags-provider"
import { getColorClasses, STATUS_COLORS, STATUS_COLOR_CLASSES, type StatusColor } from "@/lib/status-colors"
import { isOverdue, formatRelativeTime } from "@/lib/utils"
import { PRIORITIES, PRIORITY_CONFIG, getPriorityConfig } from "@/lib/priority"
import { DialogHeader } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Avatar } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { withTaskParam } from "@/lib/url-params"
import { useToast } from "@/components/toast-provider"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu"

interface TaskDetailContentProps {
  taskId: number | null
  onUpdated: () => void
  onClose: () => void
}

export function TaskDetailContent({ taskId, onUpdated, onClose }: TaskDetailContentProps) {
  const router = useRouter()
  const { showError } = useToast()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { statuses, defaultDoneStatusId, defaultNotDoneStatusId } = useStatuses()
  const { epics, refetch: refetchEpics } = useEpics()
  const { tags, refetch: refetchTags } = useTags()
  const [addingEpic, setAddingEpic] = useState(false)
  const [newEpicLabel, setNewEpicLabel] = useState("")
  const [newEpicColor, setNewEpicColor] = useState<StatusColor>("slate")
  const [savingEpic, setSavingEpic] = useState(false)
  const [addingTag, setAddingTag] = useState(false)
  const [newTagLabel, setNewTagLabel] = useState("")
  const [newTagColor, setNewTagColor] = useState<StatusColor>("slate")
  const [savingTag, setSavingTag] = useState(false)
  const [detail, setDetail] = useState<TaskDetail | null>(null)
  const [users, setUsers] = useState<AppUser[]>([])
  const [allTasks, setAllTasks] = useState<{ task_id: number; title: string }[]>([])
  const [error, setError] = useState<string | null>(null)
  const [updatingSubtask, setUpdatingSubtask] = useState<number | null>(null)
  const [addingSubtask, setAddingSubtask] = useState(false)
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("")
  const [savingSubtask, setSavingSubtask] = useState(false)
  const [titleDraft, setTitleDraft] = useState("")
  const [editingTitle, setEditingTitle] = useState(false)
  const [descriptionDraft, setDescriptionDraft] = useState("")
  const [comments, setComments] = useState<TaskComment[]>([])
  const [commentDraft, setCommentDraft] = useState("")
  const [postingComment, setPostingComment] = useState(false)
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState("")
  const [savingEdit, setSavingEdit] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([])
  const [newChecklistText, setNewChecklistText] = useState("")
  const [addingChecklistItem, setAddingChecklistItem] = useState(false)
  const [savingChecklistItem, setSavingChecklistItem] = useState(false)
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [addingTimeEntry, setAddingTimeEntry] = useState(false)
  const [newEntryDate, setNewEntryDate] = useState("")
  const [newEntryHours, setNewEntryHours] = useState("")
  const [newEntryNote, setNewEntryNote] = useState("")
  const [savingTimeEntry, setSavingTimeEntry] = useState(false)

  const fetchDetail = useCallback(async () => {
    if (!taskId) return
    try {
      const res = await fetch(`/api/tasks/${taskId}/detail`)
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setDetail(data)
      setTitleDraft(data.title)
      setDescriptionDraft(data.description ?? "")
    } catch (err) {
      console.error("タスク詳細取得エラー", err)
      setError("タスク詳細の読み込みに失敗しました")
    }
  }, [taskId])

  const fetchComments = useCallback(async () => {
    if (!taskId) return
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`)
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setComments(data)
    } catch (err) {
      console.error("コメント取得エラー", err)
    }
  }, [taskId])

  const fetchChecklist = useCallback(async () => {
    if (!taskId) return
    try {
      const res = await fetch(`/api/tasks/${taskId}/checklist`)
      if (!res.ok) throw new Error("Failed to fetch")
      setChecklistItems(await res.json())
    } catch (err) {
      console.error("チェックリスト取得エラー", err)
    }
  }, [taskId])

  const fetchTimeEntries = useCallback(async () => {
    if (!taskId) return
    try {
      const res = await fetch(`/api/tasks/${taskId}/time-entries`)
      if (!res.ok) throw new Error("Failed to fetch")
      setTimeEntries(await res.json())
    } catch (err) {
      console.error("工数記録取得エラー", err)
    }
  }, [taskId])

  useEffect(() => {
    if (taskId) {
      setDetail(null)
      setError(null)
      setEditingTitle(false)
      setComments([])
      setCommentDraft("")
      setEditingCommentId(null)
      setChecklistItems([])
      setAddingChecklistItem(false)
      setNewChecklistText("")
      setTimeEntries([])
      setAddingTimeEntry(false)
      setNewEntryDate("")
      setNewEntryHours("")
      setNewEntryNote("")
      fetchDetail()
      fetchComments()
      fetchChecklist()
      fetchTimeEntries()
      fetch("/api/users")
        .then((r) => r.json())
        .then(setUsers)
        .catch(() => {})
      fetch("/api/tasks")
        .then((r) => r.json())
        .then(setAllTasks)
        .catch(() => {})
      fetch("/api/me")
        .then((r) => r.json())
        .then((data) => {
          setCurrentUserEmail(data.email ?? null)
          setCurrentUserId(data.user_id ?? null)
        })
        .catch(() => {})
    }
  }, [taskId, fetchDetail, fetchComments, fetchChecklist, fetchTimeEntries])

  async function patchTask(fields: Record<string, unknown>) {
    if (!taskId) return
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      })
      if (!res.ok) throw new Error("Failed to update")
      await fetchDetail()
      onUpdated()
    } catch (err) {
      console.error("タスク更新エラー", err)
      showError("タスクの更新に失敗しました")
    }
  }

  async function createAndAssignEpic() {
    if (!newEpicLabel.trim()) return
    setSavingEpic(true)
    try {
      const res = await fetch("/api/epics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newEpicLabel, color: newEpicColor }),
      })
      if (!res.ok) throw new Error("Failed to create epic")
      const created = await res.json()
      await refetchEpics()
      await patchTask({ epic_id: created.epic_id })
      setAddingEpic(false)
      setNewEpicLabel("")
      setNewEpicColor("slate")
    } catch (err) {
      console.error("エピック作成エラー", err)
      showError("エピックの作成に失敗しました")
    } finally {
      setSavingEpic(false)
    }
  }

  async function toggleTag(tagId: string, currentlyAttached: boolean) {
    if (!taskId) return
    try {
      const res = currentlyAttached
        ? await fetch(`/api/tasks/${taskId}/tags/${tagId}`, { method: "DELETE" })
        : await fetch(`/api/tasks/${taskId}/tags`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tag_id: tagId }),
          })
      if (!res.ok) throw new Error("Failed to toggle tag")
      await fetchDetail()
      onUpdated()
    } catch (err) {
      console.error("タグ更新エラー", err)
      showError("タグの更新に失敗しました")
    }
  }

  async function createAndAssignTag() {
    if (!newTagLabel.trim()) return
    setSavingTag(true)
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newTagLabel, color: newTagColor }),
      })
      if (!res.ok) throw new Error("Failed to create tag")
      const created = await res.json()
      await refetchTags()
      await toggleTag(created.tag_id, false)
      setAddingTag(false)
      setNewTagLabel("")
      setNewTagColor("slate")
    } catch (err) {
      console.error("タグ作成エラー", err)
      showError("タグの作成に失敗しました")
    } finally {
      setSavingTag(false)
    }
  }

  async function toggleSubtask(subtaskId: number, currentStatus: string) {
    const currentIsDone = statuses.find((s) => s.status_id === currentStatus)?.is_done ?? false
    const newStatus = currentIsDone ? defaultNotDoneStatusId : defaultDoneStatusId
    if (!newStatus) return
    setUpdatingSubtask(subtaskId)
    try {
      const res = await fetch(`/api/tasks/${subtaskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error("Failed to update")
      await fetchDetail()
      onUpdated()
    } catch (err) {
      console.error("サブタスク更新エラー", err)
      showError("サブタスクの更新に失敗しました")
    } finally {
      setUpdatingSubtask(null)
    }
  }

  async function moveSubtask(subtaskId: number, direction: "up" | "down") {
    try {
      const res = await fetch(`/api/tasks/${subtaskId}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direction }),
      })
      if (!res.ok) throw new Error("Failed to move")
      await fetchDetail()
    } catch (err) {
      console.error("サブタスク並び替えエラー", err)
      showError("サブタスクの並び替えに失敗しました")
    }
  }

  async function promoteSubtask(subtaskId: number, title: string) {
    if (!window.confirm(`「${title}」を独立タスク化しますか？サブタスクではなくなり、カンバン上に単独で表示されます。`)) return
    try {
      const res = await fetch(`/api/tasks/${subtaskId}/promote`, { method: "POST" })
      if (!res.ok) throw new Error("Failed to promote")
      await fetchDetail()
      onUpdated()
    } catch (err) {
      console.error("独立タスク化エラー", err)
      showError("独立タスク化に失敗しました")
    }
  }

  async function createSubtask() {
    if (!taskId || !newSubtaskTitle.trim() || !defaultNotDoneStatusId) return
    setSavingSubtask(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newSubtaskTitle, status: defaultNotDoneStatusId }),
      })
      if (!res.ok) throw new Error("Failed to create subtask")
      setAddingSubtask(false)
      setNewSubtaskTitle("")
      await fetchDetail()
      onUpdated()
    } catch (err) {
      console.error("サブタスク作成エラー", err)
      showError("サブタスクの作成に失敗しました")
    } finally {
      setSavingSubtask(false)
    }
  }

  async function postComment() {
    if (!taskId || !commentDraft.trim()) return
    setPostingComment(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentDraft.trim() }),
      })
      if (!res.ok) throw new Error("Failed to post")
      setCommentDraft("")
      await fetchComments()
    } catch (err) {
      console.error("コメント投稿エラー", err)
      showError("コメントの投稿に失敗しました")
    } finally {
      setPostingComment(false)
    }
  }

  async function saveCommentEdit(commentId: string) {
    if (!taskId || !editDraft.trim()) return
    setSavingEdit(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments/${commentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: editDraft.trim() }),
      })
      if (!res.ok) throw new Error("Failed to update")
      setEditingCommentId(null)
      await fetchComments()
    } catch (err) {
      console.error("コメント編集エラー", err)
      showError("コメントの編集に失敗しました")
    } finally {
      setSavingEdit(false)
    }
  }

  async function deleteTask() {
    if (!taskId) return
    if (!window.confirm("このタスクを削除しますか？サブタスクも一緒に削除されます。この操作は元に戻せません。")) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete")
      onUpdated()
      onClose()
    } catch (err) {
      console.error("タスク削除エラー", err)
      showError("タスクの削除に失敗しました")
      setDeleting(false)
    }
  }

  async function duplicateTask() {
    if (!taskId) return
    setDuplicating(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}/duplicate`, { method: "POST" })
      if (!res.ok) throw new Error("Failed to duplicate")
      const created = await res.json()
      onUpdated()
      router.replace(`${pathname}?${withTaskParam(searchParams, created.task_id)}`, { scroll: false })
    } catch (err) {
      console.error("タスク複製エラー", err)
      showError("タスクの複製に失敗しました")
    } finally {
      setDuplicating(false)
    }
  }

  async function addChecklistItem() {
    if (!taskId || !newChecklistText.trim()) return
    setSavingChecklistItem(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}/checklist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: newChecklistText }),
      })
      if (!res.ok) throw new Error("Failed to create checklist item")
      setNewChecklistText("")
      setAddingChecklistItem(false)
      await fetchChecklist()
    } catch (err) {
      console.error("チェックリスト追加エラー", err)
      showError("チェックリスト項目の追加に失敗しました")
    } finally {
      setSavingChecklistItem(false)
    }
  }

  async function toggleChecklistItem(itemId: string, currentlyChecked: boolean) {
    try {
      const res = await fetch(`/api/tasks/${taskId}/checklist/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_checked: !currentlyChecked }),
      })
      if (!res.ok) throw new Error("Failed to update checklist item")
      await fetchChecklist()
    } catch (err) {
      console.error("チェックリスト更新エラー", err)
      showError("チェックリスト項目の更新に失敗しました")
    }
  }

  async function deleteChecklistItem(itemId: string) {
    try {
      const res = await fetch(`/api/tasks/${taskId}/checklist/${itemId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete checklist item")
      await fetchChecklist()
    } catch (err) {
      console.error("チェックリスト削除エラー", err)
      showError("チェックリスト項目の削除に失敗しました")
    }
  }

  async function addTimeEntry() {
    if (!taskId || !newEntryDate || !newEntryHours) return
    const hours = Number(newEntryHours)
    if (!Number.isFinite(hours) || hours <= 0) return
    setSavingTimeEntry(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}/time-entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entry_date: newEntryDate, hours, note: newEntryNote || null }),
      })
      if (!res.ok) throw new Error("Failed to create time entry")
      setAddingTimeEntry(false)
      setNewEntryDate("")
      setNewEntryHours("")
      setNewEntryNote("")
      await fetchTimeEntries()
    } catch (err) {
      console.error("工数記録追加エラー", err)
      showError("工数記録の追加に失敗しました")
    } finally {
      setSavingTimeEntry(false)
    }
  }

  async function deleteTimeEntry(entryId: string) {
    try {
      const res = await fetch(`/api/tasks/${taskId}/time-entries/${entryId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete time entry")
      await fetchTimeEntries()
    } catch (err) {
      console.error("工数記録削除エラー", err)
      showError("工数記録の削除に失敗しました")
    }
  }

  async function deleteComment(commentId: string) {
    if (!taskId) return
    if (!window.confirm("コメントを削除しますか？")) return
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments/${commentId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete")
      await fetchComments()
    } catch (err) {
      console.error("コメント削除エラー", err)
      showError("コメントの削除に失敗しました")
    }
  }

  const totalHours = timeEntries.reduce((sum, e) => sum + e.hours, 0)
  const progressPercent = detail ? Math.round(detail.progress_rate * 100) : 0
  const statusConfig = detail ? statuses.find((s) => s.status_id === detail.status) : undefined
  const colorClasses = statusConfig ? getColorClasses(statusConfig.color) : null
  const epicConfig = detail?.epic_id ? epics.find((e) => e.epic_id === detail.epic_id) : undefined
  const epicColorClasses = epicConfig ? getColorClasses(epicConfig.color) : null
  const overdue = detail ? isOverdue(detail.end_date, statusConfig?.is_done ?? false) : false
  const priorityConfig = detail ? getPriorityConfig(detail.priority) : null
  const PriorityIcon = priorityConfig?.icon

  return (
    <>
      {error && <div className="text-red-500 text-sm">{error}</div>}

      {!error && !detail && (
        <div className="space-y-4">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}

      {detail && (
        <>
          <DialogHeader>
            {editingTitle ? (
              <Input
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => {
                  setEditingTitle(false)
                  if (titleDraft.trim() && titleDraft !== detail.title) {
                    patchTask({ title: titleDraft.trim() })
                  } else {
                    setTitleDraft(detail.title)
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur()
                  if (e.key === "Escape") {
                    setTitleDraft(detail.title)
                    setEditingTitle(false)
                  }
                }}
                className="text-xl font-bold h-auto py-1"
              />
            ) : (
              <h1
                className="text-xl font-bold tracking-tight cursor-text hover:bg-muted/50 rounded px-1 -mx-1 pr-6"
                onClick={() => setEditingTitle(true)}
              >
                {detail.title}
              </h1>
            )}
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-3 mt-2">
            <DropdownMenu>
              <DropdownMenuTrigger
                className={`inline-flex items-center gap-1 text-xs font-semibold rounded-full border px-2.5 py-1 outline-none ${colorClasses?.badgeClass ?? ""}`}
              >
                {statusConfig?.label ?? detail.status}
                <ChevronDown className="h-3 w-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {statuses.map((s) => (
                  <DropdownMenuItem key={s.status_id} onClick={() => patchTask({ status: s.status_id })}>
                    {s.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                className={`inline-flex items-center gap-1 text-xs font-semibold rounded-full border px-2.5 py-1 outline-none ${priorityConfig?.colorClass ?? "text-muted-foreground"}`}
              >
                {PriorityIcon && <PriorityIcon className="h-3 w-3" />}
                {priorityConfig?.label ?? "優先度なし"}
                <ChevronDown className="h-3 w-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => patchTask({ priority: null })}>優先度なし</DropdownMenuItem>
                {PRIORITIES.map((p) => {
                  const Icon = PRIORITY_CONFIG[p].icon
                  return (
                    <DropdownMenuItem key={p} onClick={() => patchTask({ priority: p })}>
                      <Icon className={`h-3.5 w-3.5 mr-1.5 ${PRIORITY_CONFIG[p].colorClass}`} />
                      {PRIORITY_CONFIG[p].label}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {addingEpic ? (
              <div className="flex items-center gap-2 flex-wrap p-2 rounded-md border border-border w-full">
                <Input
                  autoFocus
                  placeholder="エピック名"
                  value={newEpicLabel}
                  onChange={(e) => setNewEpicLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") createAndAssignEpic()
                    if (e.key === "Escape") setAddingEpic(false)
                  }}
                  maxLength={100}
                  className="h-8 flex-1 min-w-[120px]"
                />
                <div className="flex gap-1.5">
                  {STATUS_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewEpicColor(c)}
                      className={`h-5 w-5 rounded-full ${STATUS_COLOR_CLASSES[c].swatchClass} ${
                        newEpicColor === c ? "ring-2 ring-offset-1 ring-ring" : ""
                      }`}
                      aria-label={c}
                    />
                  ))}
                </div>
                <Button size="sm" onClick={createAndAssignEpic} disabled={savingEpic || !newEpicLabel.trim()}>
                  追加
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setAddingEpic(false)}>
                  キャンセル
                </Button>
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={`inline-flex items-center gap-1 text-xs font-semibold rounded-full border px-2.5 py-1 outline-none ${epicColorClasses?.badgeClass ?? "text-muted-foreground"}`}
                >
                  {epicConfig?.label ?? "エピックなし"}
                  <ChevronDown className="h-3 w-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem onClick={() => patchTask({ epic_id: null })}>エピックなし</DropdownMenuItem>
                  {epics.map((epic) => (
                    <DropdownMenuItem key={epic.epic_id} onClick={() => patchTask({ epic_id: epic.epic_id })}>
                      {epic.label}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuItem onClick={() => setAddingEpic(true)}>+ 新しいエピックを追加</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {addingTag ? (
              <div className="flex items-center gap-2 flex-wrap p-2 rounded-md border border-border w-full">
                <Input
                  autoFocus
                  placeholder="タグ名"
                  value={newTagLabel}
                  onChange={(e) => setNewTagLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") createAndAssignTag()
                    if (e.key === "Escape") setAddingTag(false)
                  }}
                  maxLength={100}
                  className="h-8 flex-1 min-w-[120px]"
                />
                <div className="flex gap-1.5">
                  {STATUS_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewTagColor(c)}
                      className={`h-5 w-5 rounded-full ${STATUS_COLOR_CLASSES[c].swatchClass} ${
                        newTagColor === c ? "ring-2 ring-offset-1 ring-ring" : ""
                      }`}
                      aria-label={c}
                    />
                  ))}
                </div>
                <Button size="sm" onClick={createAndAssignTag} disabled={savingTag || !newTagLabel.trim()}>
                  追加
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setAddingTag(false)}>
                  キャンセル
                </Button>
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex items-center gap-1 text-xs font-semibold rounded-full border px-2.5 py-1 outline-none text-muted-foreground">
                  {detail.tag_ids.length > 0
                    ? tags
                        .filter((t) => detail.tag_ids.includes(t.tag_id))
                        .map((t) => t.label)
                        .join(", ")
                    : "タグなし"}
                  <ChevronDown className="h-3 w-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {tags.map((tag) => (
                    <DropdownMenuCheckboxItem
                      key={tag.tag_id}
                      checked={detail.tag_ids.includes(tag.tag_id)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={() => toggleTag(tag.tag_id, detail.tag_ids.includes(tag.tag_id))}
                    >
                      {tag.label}
                    </DropdownMenuCheckboxItem>
                  ))}
                  <DropdownMenuItem onClick={() => setAddingTag(true)}>+ 新しいタグを追加</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex items-center gap-1.5 text-sm text-muted-foreground outline-none">
                <Avatar name={detail.assignee} />
                {detail.assignee ?? "未割当"}
                <ChevronDown className="h-3 w-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => patchTask({ assignee: null })}>未割当</DropdownMenuItem>
                {detail.assignee && !users.some((u) => u.display_name === detail.assignee || u.email === detail.assignee) && (
                  <DropdownMenuItem onClick={() => patchTask({ assignee: detail.assignee })}>
                    {detail.assignee}
                  </DropdownMenuItem>
                )}
                {users.map((u) => (
                  <DropdownMenuItem
                    key={u.email}
                    onClick={() => patchTask({ assignee: u.display_name ?? u.email })}
                  >
                    {u.display_name ?? u.email}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <span
              className={`flex items-center gap-1.5 text-sm ${
                overdue ? "text-red-600 dark:text-red-400 font-medium" : "text-muted-foreground"
              }`}
            >
              {overdue && <Flame className="h-3.5 w-3.5" />}
              <input
                type="date"
                value={detail.start_date ?? ""}
                max={detail.end_date ?? undefined}
                onChange={(e) => patchTask({ start_date: e.target.value || null })}
                className="bg-transparent text-sm"
              />
              〜
              <input
                type="date"
                value={detail.end_date ?? ""}
                min={detail.start_date ?? undefined}
                onChange={(e) => patchTask({ end_date: e.target.value || null })}
                className="bg-transparent text-sm"
              />
            </span>

            <button
              onClick={() => patchTask({ is_milestone: !detail.is_milestone })}
              className={`inline-flex items-center gap-1 text-xs font-semibold rounded-full border px-2.5 py-1 outline-none transition-colors ${
                detail.is_milestone
                  ? "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800"
                  : "text-muted-foreground"
              }`}
            >
              <Milestone className="h-3 w-3" />
              マイルストーン
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex items-center gap-1 text-xs font-semibold rounded-full border px-2.5 py-1 outline-none text-muted-foreground">
                <GitBranch className="h-3 w-3" />
                {detail.depends_on_title ? `依存先: ${detail.depends_on_title}` : "依存先なし"}
                <ChevronDown className="h-3 w-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => patchTask({ depends_on_task_id: null })}>依存先なし</DropdownMenuItem>
                {allTasks
                  .filter((t) => t.task_id !== detail.task_id)
                  .map((t) => (
                    <DropdownMenuItem key={t.task_id} onClick={() => patchTask({ depends_on_task_id: t.task_id })}>
                      {t.title}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="mt-4">
            <h2 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-2">概要</h2>
            <Textarea
              value={descriptionDraft}
              onChange={(e) => setDescriptionDraft(e.target.value)}
              onBlur={() => {
                if (descriptionDraft !== (detail.description ?? "")) {
                  patchTask({ description: descriptionDraft.trim() ? descriptionDraft : null })
                }
              }}
              placeholder="タスクの概要を入力"
              className="min-h-20 text-sm"
            />
          </div>

          {detail.subtask_total > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-xs uppercase tracking-wide font-medium text-muted-foreground">進捗</span>
                <span className="font-bold text-primary">{progressPercent}%</span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {detail.subtask_done}/{detail.subtask_total} 完了
              </p>
            </div>
          )}

          {detail.parent_task_id === null && (
            <div className="mt-4">
              <h2 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-3">
                サブタスク
              </h2>
              {detail.subtasks.length > 0 ? (
                <ul className="space-y-2 mb-2">
                  {detail.subtasks.map((sub, idx) => {
                    const subIsDone = statuses.find((s) => s.status_id === sub.status)?.is_done ?? false
                    const subEpic = sub.epic_id ? epics.find((e) => e.epic_id === sub.epic_id) : undefined
                    const subTags = tags.filter((t) => sub.tag_ids.includes(t.tag_id))
                    const subPriorityConfig = getPriorityConfig(sub.priority)
                    const SubPriorityIcon = subPriorityConfig?.icon
                    const hasBadges = Boolean(subEpic) || subTags.length > 0 || Boolean(subPriorityConfig) || Boolean(sub.end_date)
                    return (
                      <li
                        key={sub.task_id}
                        onClick={() => router.replace(`${pathname}?${withTaskParam(searchParams, sub.task_id)}`, { scroll: false })}
                        className="group flex flex-col gap-1.5 p-3 rounded-md border border-border hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleSubtask(sub.task_id, sub.status)
                            }}
                            disabled={updatingSubtask === sub.task_id}
                            className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                              subIsDone
                                ? "bg-primary border-primary text-primary-foreground"
                                : "border-muted-foreground hover:border-primary"
                            }`}
                          >
                            {subIsDone && (
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>
                          <span className={`text-sm flex-1 ${subIsDone ? "line-through text-muted-foreground" : ""}`}>
                            {sub.title}
                          </span>
                          <Avatar name={sub.assignee} />
                          <div className="flex items-center opacity-0 group-hover:opacity-100 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                moveSubtask(sub.task_id, "up")
                              }}
                              disabled={idx === 0}
                              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30"
                              aria-label="上に移動"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                moveSubtask(sub.task_id, "down")
                              }}
                              disabled={idx === detail.subtasks.length - 1}
                              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30"
                              aria-label="下に移動"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                promoteSubtask(sub.task_id, sub.title)
                              }}
                              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                              aria-label="独立タスク化"
                              title="独立タスク化"
                            >
                              <Link2Off className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        {hasBadges && (
                          <div className="flex flex-wrap items-center gap-1 pl-8">
                            {subEpic && (
                              <span
                                className={`inline-block text-[10px] font-semibold rounded px-1.5 py-0.5 ${getColorClasses(subEpic.color).badgeClass}`}
                              >
                                {subEpic.label}
                              </span>
                            )}
                            {subTags.map((tag) => (
                              <span
                                key={tag.tag_id}
                                className={`inline-block text-[10px] font-semibold rounded px-1.5 py-0.5 ${getColorClasses(tag.color).badgeClass}`}
                              >
                                {tag.label}
                              </span>
                            ))}
                            {SubPriorityIcon && (
                              <span className={`inline-flex items-center gap-0.5 text-[10px] font-medium ${subPriorityConfig.colorClass}`}>
                                <SubPriorityIcon className="h-3 w-3" />
                                {subPriorityConfig.label}
                              </span>
                            )}
                            {sub.end_date && (
                              <span className="text-[10px] text-muted-foreground">〜{sub.end_date}</span>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground mb-2">サブタスクはありません</p>
              )}

              {addingSubtask ? (
                <div className="flex flex-col gap-2 w-full rounded-md border border-border bg-card p-3">
                  <Input
                    autoFocus
                    placeholder="サブタスク名"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") createSubtask()
                      if (e.key === "Escape") {
                        setAddingSubtask(false)
                        setNewSubtaskTitle("")
                      }
                    }}
                    maxLength={200}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={createSubtask} disabled={savingSubtask || !newSubtaskTitle.trim()}>
                      追加
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setAddingSubtask(false)
                        setNewSubtaskTitle("")
                      }}
                    >
                      キャンセル
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAddingSubtask(true)}
                  className="flex items-center gap-1.5 w-full rounded-md border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors px-3 py-2 text-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  サブタスクを追加
                </button>
              )}
            </div>
          )}

          <div className="mt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs uppercase tracking-wide font-medium text-muted-foreground">
                チェックリスト
              </h2>
              {checklistItems.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {checklistItems.filter((i) => i.is_checked).length}/{checklistItems.length} 完了
                </span>
              )}
            </div>
            {checklistItems.length > 0 && (
              <ul className="space-y-1.5 mb-2">
                {checklistItems.map((item) => (
                  <li
                    key={item.item_id}
                    className="group flex items-center gap-2.5 px-1 py-1 rounded hover:bg-muted/50 transition-colors"
                  >
                    <button
                      onClick={() => toggleChecklistItem(item.item_id, item.is_checked)}
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                        item.is_checked
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-muted-foreground hover:border-primary"
                      }`}
                    >
                      {item.is_checked && (
                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                    <span className={`text-sm flex-1 ${item.is_checked ? "line-through text-muted-foreground" : ""}`}>
                      {item.text}
                    </span>
                    <button
                      onClick={() => deleteChecklistItem(item.item_id)}
                      className="opacity-0 group-hover:opacity-100 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="チェックリスト項目を削除"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {addingChecklistItem ? (
              <div className="flex gap-2">
                <Input
                  autoFocus
                  value={newChecklistText}
                  onChange={(e) => setNewChecklistText(e.target.value)}
                  placeholder="項目を入力"
                  maxLength={500}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addChecklistItem()
                    if (e.key === "Escape") {
                      setAddingChecklistItem(false)
                      setNewChecklistText("")
                    }
                  }}
                  className="h-8"
                />
                <Button size="sm" onClick={addChecklistItem} disabled={savingChecklistItem || !newChecklistText.trim()}>
                  追加
                </Button>
              </div>
            ) : (
              <button
                onClick={() => setAddingChecklistItem(true)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Plus className="h-3 w-3" />
                項目を追加
              </button>
            )}
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs uppercase tracking-wide font-medium text-muted-foreground">
                工数
              </h2>
              {timeEntries.length > 0 && (
                <span className="text-xs font-medium text-primary">合計 {totalHours}h</span>
              )}
            </div>
            {timeEntries.length > 0 && (
              <ul className="space-y-1.5 mb-2">
                {timeEntries.map((entry) => (
                  <li
                    key={entry.entry_id}
                    className="group flex items-center gap-2.5 px-1 py-1 rounded hover:bg-muted/50 transition-colors text-sm"
                  >
                    <span className="text-muted-foreground shrink-0">{entry.entry_date}</span>
                    <span className="font-medium shrink-0">{entry.hours}h</span>
                    {entry.note && <span className="text-muted-foreground truncate">{entry.note}</span>}
                    <span className="flex-1" />
                    <button
                      onClick={() => deleteTimeEntry(entry.entry_id)}
                      className="opacity-0 group-hover:opacity-100 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="工数記録を削除"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {addingTimeEntry ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={newEntryDate}
                  onChange={(e) => setNewEntryDate(e.target.value)}
                  className="h-8 px-2 rounded-md text-sm bg-muted/50 border border-border"
                />
                <Input
                  type="number"
                  min={0.5}
                  step={0.5}
                  max={24}
                  value={newEntryHours}
                  onChange={(e) => setNewEntryHours(e.target.value)}
                  placeholder="時間"
                  className="h-8 w-20"
                />
                <Input
                  value={newEntryNote}
                  onChange={(e) => setNewEntryNote(e.target.value)}
                  placeholder="メモ（任意）"
                  maxLength={500}
                  className="h-8 flex-1 min-w-[120px]"
                />
                <Button
                  size="sm"
                  onClick={addTimeEntry}
                  disabled={savingTimeEntry || !newEntryDate || !newEntryHours}
                >
                  追加
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setAddingTimeEntry(false)}>
                  キャンセル
                </Button>
              </div>
            ) : (
              <button
                onClick={() => {
                  const today = new Date()
                  setNewEntryDate(
                    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
                  )
                  setAddingTimeEntry(true)
                }}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Plus className="h-3 w-3" />
                工数を記録
              </button>
            )}
          </div>

          <div className="mt-4">
            <h2 className="text-xs uppercase tracking-wide font-medium text-muted-foreground mb-3">
              コメント
            </h2>
            {comments.length > 0 ? (
              <ul className="space-y-3 mb-3">
                {comments.map((c) => {
                  const isOwn = c.author_user_id
                    ? c.author_user_id === currentUserId
                    : currentUserEmail !== null && c.author_email === currentUserEmail
                  const isEditing = editingCommentId === c.comment_id
                  return (
                    <li key={c.comment_id} className="group flex gap-2.5">
                      <Avatar name={c.display_name ?? c.author_email} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{c.display_name ?? c.author_email}</span>
                          <span className="text-xs text-muted-foreground">{formatRelativeTime(c.created_at)}</span>
                          {isOwn && !isEditing && (
                            <span className="hidden group-hover:inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingCommentId(c.comment_id)
                                  setEditDraft(c.body)
                                }}
                                className="text-muted-foreground hover:text-foreground"
                                aria-label="コメントを編集"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => deleteComment(c.comment_id)}
                                className="text-muted-foreground hover:text-destructive"
                                aria-label="コメントを削除"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </span>
                          )}
                        </div>
                        {isEditing ? (
                          <div className="mt-1 space-y-1.5">
                            <Textarea
                              autoFocus
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                                  e.preventDefault()
                                  saveCommentEdit(c.comment_id)
                                }
                                if (e.key === "Escape") setEditingCommentId(null)
                              }}
                              className="text-sm min-h-14"
                              disabled={savingEdit}
                            />
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => saveCommentEdit(c.comment_id)}
                                disabled={savingEdit || !editDraft.trim()}
                                className="inline-flex items-center gap-1 text-xs text-primary disabled:opacity-50"
                              >
                                <Check className="h-3 w-3" />
                                保存
                              </button>
                              <button
                                onClick={() => setEditingCommentId(null)}
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground"
                              >
                                <X className="h-3 w-3" />
                                キャンセル
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-ol:my-1">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{c.body}</ReactMarkdown>
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground mb-3">コメントはありません</p>
            )}
            <div className="flex gap-2 items-end">
              <Textarea
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault()
                    postComment()
                  }
                }}
                placeholder="コメントを入力（Markdown対応、Ctrl/Cmd+Enterで投稿）"
                disabled={postingComment}
                className="min-h-14"
              />
              <Button size="sm" onClick={postComment} disabled={postingComment || !commentDraft.trim()}>
                投稿
              </Button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border flex items-center gap-4">
            <button
              onClick={duplicateTask}
              disabled={duplicating}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline disabled:opacity-50"
            >
              このタスクを複製
            </button>
            <button
              onClick={deleteTask}
              disabled={deleting}
              className="text-xs text-destructive hover:underline disabled:opacity-50"
            >
              このタスクを削除
            </button>
          </div>
        </>
      )}
    </>
  )
}
