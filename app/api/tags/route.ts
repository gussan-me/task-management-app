import { listTags, createTag, TAG_COLORS } from "@/lib/tags"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const rows = await listTags()
    const tags = rows.map((r: Record<string, any>) => ({
      tag_id: r.TAG_ID as string,
      label: r.LABEL as string,
      color: r.COLOR as string,
    }))
    return Response.json(tags)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/tags]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch tags" },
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
    if (!TAG_COLORS.includes(color)) {
      return Response.json({ error: "Invalid color" }, { status: 400 })
    }

    const created = await createTag({ label, color })
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tags]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create tag" },
      { status: 500 }
    )
  }
}
