import { duplicateTask } from "@/lib/tasks"

export const dynamic = "force-dynamic"

export async function POST(_request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const created = await duplicateTask(Number(taskId))
    if (!created) {
      return Response.json({ error: "Task not found" }, { status: 404 })
    }
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/duplicate]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to duplicate task" },
      { status: 500 }
    )
  }
}
