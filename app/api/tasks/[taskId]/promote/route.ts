import { promoteSubtask } from "@/lib/tasks"

export const dynamic = "force-dynamic"

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params
    await promoteSubtask(Number(taskId))
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/promote]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to promote subtask" },
      { status: 500 }
    )
  }
}
