import { listBoardTasks, createTask } from "@/lib/tasks"
import { getValidStatusIds } from "@/lib/task-statuses"
import { listAllTaskTagLinks } from "@/lib/tags"

export const dynamic = "force-dynamic"

function toDateStr(val: unknown): string | null {
  if (!val) return null
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return String(val)
}

export async function GET() {
  try {
    const [rows, tagLinks] = await Promise.all([listBoardTasks(), listAllTaskTagLinks()])
    const tagIdsByTask = new Map<number, string[]>()
    for (const link of tagLinks) {
      const taskId = Number(link.TASK_ID)
      const list = tagIdsByTask.get(taskId) ?? []
      list.push(link.TAG_ID as string)
      tagIdsByTask.set(taskId, list)
    }

    const tasks = rows.map((r: Record<string, any>) => ({
      task_id: r.TASK_ID,
      title: r.TITLE,
      assignee: r.ASSIGNEE,
      status: r.STATUS,
      start_date: toDateStr(r.START_DATE),
      end_date: toDateStr(r.END_DATE),
      sort_order: r.SORT_ORDER,
      owner_email: r.OWNER_EMAIL,
      epic_id: r.EPIC_ID,
      priority: r.PRIORITY,
      parent_task_id: r.PARENT_TASK_ID,
      parent_title: r.PARENT_TITLE,
      is_milestone: r.IS_MILESTONE,
      tag_ids: tagIdsByTask.get(Number(r.TASK_ID)) ?? [],
      subtask_total: r.SUBTASK_TOTAL,
      subtask_done: r.SUBTASK_DONE,
      progress_rate: r.PROGRESS_RATE,
    }))
    return Response.json(tasks)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/tasks]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch tasks" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const title = typeof body.title === "string" ? body.title.trim() : ""
    const status = body.status

    if (!title) {
      return Response.json({ error: "title is required" }, { status: 400 })
    }
    const validIds = await getValidStatusIds()
    if (!status || !validIds.includes(status)) {
      return Response.json({ error: "Invalid status" }, { status: 400 })
    }

    const created = await createTask({ title, status })
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create task" },
      { status: 500 }
    )
  }
}
