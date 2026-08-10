import { permanentlyDeleteTag, updateTag, TAG_COLORS } from "@/lib/tags"

export const dynamic = "force-dynamic"

export async function PATCH(request: Request, { params }: { params: Promise<{ tagId: string }> }) {
  try {
    const { tagId } = await params
    const body = await request.json()
    const patch: { label?: string; color?: (typeof TAG_COLORS)[number] } = {}

    if (body.label !== undefined) {
      if (typeof body.label !== "string" || !body.label.trim()) {
        return Response.json({ error: "Invalid label" }, { status: 400 })
      }
      patch.label = body.label
    }
    if (body.color !== undefined) {
      if (!TAG_COLORS.includes(body.color)) {
        return Response.json({ error: "Invalid color" }, { status: 400 })
      }
      patch.color = body.color
    }

    await updateTag(tagId, patch)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[PATCH /api/tags/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to update tag" },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ tagId: string }> }) {
  try {
    const { tagId } = await params
    await permanentlyDeleteTag(tagId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/tags/:id]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete tag" },
      { status: 500 }
    )
  }
}
