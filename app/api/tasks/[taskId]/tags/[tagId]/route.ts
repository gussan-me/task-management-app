import { detachTag } from "@/lib/tags"

export const dynamic = "force-dynamic"

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ taskId: string; tagId: string }> }
) {
  try {
    const { taskId, tagId } = await params
    await detachTag(Number(taskId), tagId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/tasks/:id/tags/:tagId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to detach tag" },
      { status: 500 }
    )
  }
}
