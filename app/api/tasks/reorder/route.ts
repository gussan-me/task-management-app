import { reorderTasks } from "@/lib/tasks"
import { getValidStatusIds } from "@/lib/task-statuses"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const updates: { task_id: number; sort_order: number; status: string }[] = body.updates
    if (!Array.isArray(updates)) {
      return Response.json({ error: "updates array is required" }, { status: 400 })
    }
    const validIds = await getValidStatusIds()
    if (updates.some((u) => !validIds.includes(u.status))) {
      return Response.json({ error: "Invalid status in updates" }, { status: 400 })
    }
    await reorderTasks(updates)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/reorder]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to reorder tasks" },
      { status: 500 }
    )
  }
}
