import { getTaskDetail } from "@/lib/tasks"
import { listTagsForTask } from "@/lib/tags"

export const dynamic = "force-dynamic"

function toDateStr(val: unknown): string | null {
  if (!val) return null
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return String(val)
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params
    const [{ parent, subtasks }, tagRows] = await Promise.all([
      getTaskDetail(Number(taskId)),
      listTagsForTask(Number(taskId)),
    ])

    if (!parent) {
      return Response.json({ error: "Task not found" }, { status: 404 })
    }

    const detail = {
      task_id: parent.TASK_ID,
      title: parent.TITLE,
      assignee: parent.ASSIGNEE,
      status: parent.STATUS,
      start_date: toDateStr(parent.START_DATE),
      end_date: toDateStr(parent.END_DATE),
      epic_id: parent.EPIC_ID,
      priority: parent.PRIORITY,
      description: parent.DESCRIPTION,
      tag_ids: tagRows.map((t: Record<string, any>) => t.TAG_ID as string),
      parent_task_id: parent.PARENT_TASK_ID,
      is_milestone: parent.IS_MILESTONE,
      depends_on_task_id: parent.DEPENDS_ON_TASK_ID,
      depends_on_title: parent.DEPENDS_ON_TITLE,
      subtask_total: parent.SUBTASK_TOTAL,
      subtask_done: parent.SUBTASK_DONE,
      progress_rate: parent.PROGRESS_RATE,
      subtasks: subtasks.map((s: Record<string, any>) => ({
        task_id: s.TASK_ID,
        title: s.TITLE,
        assignee: s.ASSIGNEE,
        status: s.STATUS,
        epic_id: s.EPIC_ID,
        priority: s.PRIORITY,
        end_date: toDateStr(s.END_DATE),
        tag_ids: s.TAG_IDS ?? [],
      })),
    }
    return Response.json(detail)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/tasks/:id/detail]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch task detail" },
      { status: 500 }
    )
  }
}
