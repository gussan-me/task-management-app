import { permanentlyDeleteEpic, updateEpic, EPIC_COLORS } from "@/lib/epics"

export const dynamic = "force-dynamic"

export async function PATCH(request: Request, { params }: { params: Promise<{ epicId: string }> }) {
  try {
    const { epicId } = await params
    const body = await request.json()
    const patch: { label?: string; color?: (typeof EPIC_COLORS)[number] } = {}

    if (body.label !== undefined) {
      if (typeof body.label !== "string" || !body.label.trim()) {
        return Response.json({ error: "Invalid label" }, { status: 400 })
      }
      patch.label = body.label
    }
    if (body.color !== undefined) {
      if (!EPIC_COLORS.includes(body.color)) {
        return Response.json({ error: "Invalid color" }, { status: 400 })
      }
      patch.color = body.color
    }

    await updateEpic(epicId, patch)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[PATCH /api/epics/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to update epic" },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ epicId: string }> }) {
  try {
    const { epicId } = await params
    await permanentlyDeleteEpic(epicId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/epics/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete epic" },
      { status: 500 }
    )
  }
}
