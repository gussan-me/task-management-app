import { getTaskDetail, createSubtask } from "@/lib/tasks"
import { getValidStatusIds } from "@/lib/task-statuses"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const parentTaskId = Number(taskId)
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

    const { parent } = await getTaskDetail(parentTaskId)
    if (!parent) {
      return Response.json({ error: "Parent task not found" }, { status: 404 })
    }
    if (parent.PARENT_TASK_ID !== null) {
      return Response.json({ error: "Cannot create a subtask under a subtask" }, { status: 400 })
    }

    const created = await createSubtask(parentTaskId, title, status)
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/subtasks]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create subtask" },
      { status: 500 }
    )
  }
}
