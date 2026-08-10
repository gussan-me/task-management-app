import { toggleChecklistItem, deleteChecklistItem } from "@/lib/checklist"

export const dynamic = "force-dynamic"

export async function PATCH(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  try {
    const { itemId } = await params
    const body = await request.json()
    if (typeof body.is_checked !== "boolean") {
      return Response.json({ error: "Invalid is_checked" }, { status: 400 })
    }
    await toggleChecklistItem(itemId, body.is_checked)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[PATCH /api/tasks/:id/checklist/:itemId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to update checklist item" },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  try {
    const { itemId } = await params
    await deleteChecklistItem(itemId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/tasks/:id/checklist/:itemId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete checklist item" },
      { status: 500 }
    )
  }
}
