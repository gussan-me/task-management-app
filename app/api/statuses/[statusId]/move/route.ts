import { moveStatus } from "@/lib/task-statuses"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: Promise<{ statusId: string }> }) {
  try {
    const { statusId } = await params
    const body = await request.json()
    const direction = body.direction

    if (direction !== "left" && direction !== "right") {
      return Response.json({ error: "Invalid direction" }, { status: 400 })
    }

    await moveStatus(statusId, direction)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/statuses/:id/move]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to move status" },
      { status: 500 }
    )
  }
}
