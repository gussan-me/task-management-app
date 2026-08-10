import { moveSubtask } from "@/lib/tasks"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const body = await request.json()
    const direction = body.direction

    if (direction !== "up" && direction !== "down") {
      return Response.json({ error: "Invalid direction" }, { status: 400 })
    }

    await moveSubtask(Number(taskId), direction)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/move]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to move subtask" },
      { status: 500 }
    )
  }
}
