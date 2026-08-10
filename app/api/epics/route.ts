import { listEpics, createEpic, EPIC_COLORS } from "@/lib/epics"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const rows = await listEpics()
    const epics = rows.map((r: Record<string, any>) => ({
      epic_id: r.EPIC_ID as string,
      label: r.LABEL as string,
      color: r.COLOR as string,
    }))
    return Response.json(epics)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/epics]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch epics" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const label = typeof body.label === "string" ? body.label.trim() : ""
    const color = body.color

    if (!label) {
      return Response.json({ error: "label is required" }, { status: 400 })
    }
    if (!EPIC_COLORS.includes(color)) {
      return Response.json({ error: "Invalid color" }, { status: 400 })
    }

    const created = await createEpic({ label, color })
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/epics]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create epic" },
      { status: 500 }
    )
  }
}
