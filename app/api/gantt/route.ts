import { getGanttTasks } from "@/lib/tasks"
import { listAllTaskTagLinks } from "@/lib/tags"

export const dynamic = "force-dynamic"

function toDateStr(val: unknown): string | null {
  if (!val) return null
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return String(val)
}

export async function GET() {
  try {
    const [rows, tagLinks] = await Promise.all([getGanttTasks(), listAllTaskTagLinks()])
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
      start_date: toDateStr(r.START_DATE),
      end_date: toDateStr(r.END_DATE),
      epic_id: r.EPIC_ID,
      tag_ids: tagIdsByTask.get(Number(r.TASK_ID)) ?? [],
      progress_rate: r.PROGRESS_RATE,
      is_done: r.IS_DONE,
      is_milestone: r.IS_MILESTONE,
      depends_on_task_id: r.DEPENDS_ON_TASK_ID,
      parent_task_id: r.PARENT_TASK_ID,
      parent_title: r.PARENT_TITLE,
    }))
    return Response.json(tasks)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/gantt]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch gantt data" },
      { status: 500 }
    )
  }
}
