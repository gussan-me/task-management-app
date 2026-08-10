import { listStatuses, createStatus, STATUS_COLORS } from "@/lib/task-statuses"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const rows = await listStatuses()
    const statuses = rows
      .map((r: Record<string, any>) => ({
        status_id: r.STATUS_ID as string,
        label: r.LABEL as string,
        color: r.COLOR as string,
        is_done: r.IS_DONE as boolean,
        sort_order: r.SORT_ORDER as number,
        wip_limit: r.WIP_LIMIT as number | null,
      }))
      .sort((a, b) => a.sort_order - b.sort_order)

    const defaultNotDoneStatusId = statuses.find((s) => !s.is_done)?.status_id ?? statuses[0]?.status_id ?? null
    const defaultDoneStatusId = statuses.find((s) => s.is_done)?.status_id ?? null

    return Response.json({ statuses, defaultNotDoneStatusId, defaultDoneStatusId })
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/statuses]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch statuses" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const label = typeof body.label === "string" ? body.label.trim() : ""
    const color = body.color
    const isDone = Boolean(body.is_done)

    if (!label) {
      return Response.json({ error: "label is required" }, { status: 400 })
    }
    if (!STATUS_COLORS.includes(color)) {
      return Response.json({ error: "Invalid color" }, { status: 400 })
    }

    const created = await createStatus({ label, color, is_done: isDone })
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/statuses]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create status" },
      { status: 500 }
    )
  }
}
