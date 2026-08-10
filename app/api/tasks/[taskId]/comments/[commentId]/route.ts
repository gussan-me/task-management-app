import { updateComment, deleteComment } from "@/lib/task-comments"

export const dynamic = "force-dynamic"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await params
    const body = await request.json()
    const text = typeof body.body === "string" ? body.body.trim() : ""

    if (!text) {
      return Response.json({ error: "body is required" }, { status: 400 })
    }

    await updateComment(commentId, text)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[PATCH /api/tasks/:id/comments/:commentId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to update comment" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ commentId: string }> }
) {
  try {
    const { commentId } = await params
    await deleteComment(commentId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/tasks/:id/comments/:commentId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete comment" },
      { status: 500 }
    )
  }
}
