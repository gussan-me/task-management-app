import { listComments, createComment } from "@/lib/task-comments"

export const dynamic = "force-dynamic"

function toIsoStr(val: unknown): string {
  if (val instanceof Date) return val.toISOString()
  return String(val)
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params
    const rows = await listComments(Number(taskId))
    const comments = rows.map((r: Record<string, any>) => ({
      comment_id: r.COMMENT_ID,
      task_id: r.TASK_ID,
      author_email: r.AUTHOR_EMAIL,
      author_user_id: r.AUTHOR_USER_ID,
      display_name: r.DISPLAY_NAME,
      body: r.BODY,
      created_at: toIsoStr(r.CREATED_AT),
    }))
    return Response.json(comments)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/tasks/:id/comments]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch comments" },
      { status: 500 }
    )
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params
    const body = await request.json()
    const text = typeof body.body === "string" ? body.body.trim() : ""

    if (!text) {
      return Response.json({ error: "body is required" }, { status: 400 })
    }

    await createComment(Number(taskId), text)
    return Response.json({ success: true }, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/comments]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create comment" },
      { status: 500 }
    )
  }
}
