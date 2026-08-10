import { updateTaskFields, permanentlyDeleteTask, getDependsOnTaskId, getTaskDateRange } from "@/lib/tasks"
import { getValidStatusIds } from "@/lib/task-statuses"

export const dynamic = "force-dynamic"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params
    const body = await request.json()
    const { status, title, assignee, start_date, end_date, epic_id, priority, description, depends_on_task_id, is_milestone } = body

    if (status !== undefined) {
      const validIds = await getValidStatusIds()
      if (!status || !validIds.includes(status)) {
        return Response.json({ error: "Invalid status" }, { status: 400 })
      }
    }
    if (title !== undefined && (typeof title !== "string" || !title.trim())) {
      return Response.json({ error: "Invalid title" }, { status: 400 })
    }
    if (priority !== undefined && priority !== null && !["high", "medium", "low"].includes(priority)) {
      return Response.json({ error: "Invalid priority" }, { status: 400 })
    }
    if (description !== undefined && description !== null && typeof description !== "string") {
      return Response.json({ error: "Invalid description" }, { status: 400 })
    }
    if (depends_on_task_id !== undefined && depends_on_task_id !== null) {
      if (typeof depends_on_task_id !== "number" || depends_on_task_id === Number(taskId)) {
        return Response.json({ error: "Invalid depends_on_task_id" }, { status: 400 })
      }
      // 直接的な循環（A→B→A）だけを防ぐ最小限のガード。3件以上をまたぐ循環までは検知しない
      const targetDependsOn = await getDependsOnTaskId(depends_on_task_id)
      if (targetDependsOn === Number(taskId)) {
        return Response.json({ error: "Circular dependency" }, { status: 400 })
      }
    }
    if (is_milestone !== undefined && typeof is_milestone !== "boolean") {
      return Response.json({ error: "Invalid is_milestone" }, { status: 400 })
    }
    if (start_date !== undefined || end_date !== undefined) {
      const current = await getTaskDateRange(Number(taskId))
      const effectiveStart = start_date !== undefined ? start_date : current.start_date
      const effectiveEnd = end_date !== undefined ? end_date : current.end_date
      if (effectiveStart && effectiveEnd && effectiveEnd < effectiveStart) {
        return Response.json({ error: "終了日は開始日より前には設定できません" }, { status: 400 })
      }
    }

    await updateTaskFields(Number(taskId), {
      status,
      title,
      assignee,
      start_date,
      end_date,
      epic_id,
      priority,
      description,
      depends_on_task_id,
      is_milestone,
    })
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[PATCH /api/tasks/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to update task" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params
    await permanentlyDeleteTask(Number(taskId))
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/tasks/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete task" },
      { status: 500 }
    )
  }
}
