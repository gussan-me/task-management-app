import { listChecklistItems, createChecklistItem } from "@/lib/checklist"

export const dynamic = "force-dynamic"

export async function GET(_request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const rows = await listChecklistItems(Number(taskId))
    const items = rows.map((r: Record<string, any>) => ({
      item_id: r.ITEM_ID as string,
      text: r.TEXT as string,
      is_checked: r.IS_CHECKED as boolean,
    }))
    return Response.json(items)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/tasks/:id/checklist]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch checklist" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const body = await request.json()
    const text = typeof body.text === "string" ? body.text.trim() : ""

    if (!text) {
      return Response.json({ error: "text is required" }, { status: 400 })
    }

    const created = await createChecklistItem(Number(taskId), text)
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/checklist]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create checklist item" },
      { status: 500 }
    )
  }
}
