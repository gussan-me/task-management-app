import {
  updateStatus,
  permanentlyDeleteStatus,
  countTasksUsingStatus,
  countStatuses,
  isLastOfDoneCategory,
  STATUS_COLORS,
} from "@/lib/task-statuses"

export const dynamic = "force-dynamic"

export async function PATCH(request: Request, { params }: { params: Promise<{ statusId: string }> }) {
  try {
    const { statusId } = await params
    const body = await request.json()
    const patch: { label?: string; color?: (typeof STATUS_COLORS)[number]; is_done?: boolean; wip_limit?: number | null } = {}

    if (body.label !== undefined) {
      if (typeof body.label !== "string" || !body.label.trim()) {
        return Response.json({ error: "Invalid label" }, { status: 400 })
      }
      patch.label = body.label
    }
    if (body.color !== undefined) {
      if (!STATUS_COLORS.includes(body.color)) {
        return Response.json({ error: "Invalid color" }, { status: 400 })
      }
      patch.color = body.color
    }
    if (body.is_done !== undefined) patch.is_done = Boolean(body.is_done)
    if (body.wip_limit !== undefined) {
      if (body.wip_limit !== null && (typeof body.wip_limit !== "number" || body.wip_limit < 1)) {
        return Response.json({ error: "Invalid wip_limit" }, { status: 400 })
      }
      patch.wip_limit = body.wip_limit
    }

    await updateStatus(statusId, patch)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[PATCH /api/statuses/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to update status" },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ statusId: string }> }) {
  try {
    const { statusId } = await params
    const [inUse, total, isLastOfCategory] = await Promise.all([
      countTasksUsingStatus(statusId),
      countStatuses(),
      isLastOfDoneCategory(statusId),
    ])

    if (inUse > 0) {
      return Response.json(
        { error: `このステータスは${inUse}件のタスクで使用中のため削除できません` },
        { status: 409 }
      )
    }
    if (total <= 1) {
      return Response.json({ error: "最後の1件は削除できません" }, { status: 409 })
    }
    if (isLastOfCategory) {
      return Response.json(
        { error: "「完了」または「未完了」扱いの最後の1件は削除できません" },
        { status: 409 }
      )
    }

    await permanentlyDeleteStatus(statusId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/statuses/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete status" },
      { status: 500 }
    )
  }
}
