import { attachTag } from "@/lib/tags"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const body = await request.json()
    const tagId = typeof body.tag_id === "string" ? body.tag_id : ""

    if (!tagId) {
      return Response.json({ error: "tag_id is required" }, { status: 400 })
    }

    await attachTag(Number(taskId), tagId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/tags]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to attach tag" },
      { status: 500 }
    )
  }
}
