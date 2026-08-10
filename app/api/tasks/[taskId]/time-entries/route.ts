import { listTimeEntries, createTimeEntry } from "@/lib/time-entries"
import { isValidCalendarDate } from "@/lib/utils"

export const dynamic = "force-dynamic"

function toDateStr(val: unknown): string | null {
  if (!val) return null
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  return String(val)
}


export async function GET(_request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const rows = await listTimeEntries(Number(taskId))
    const entries = rows.map((r: Record<string, any>) => ({
      entry_id: r.ENTRY_ID as string,
      user_email: r.USER_EMAIL as string,
      entry_date: toDateStr(r.ENTRY_DATE),
      hours: Number(r.HOURS),
      note: r.NOTE as string | null,
    }))
    return Response.json(entries)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/tasks/:id/time-entries]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch time entries" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const { taskId } = await params
    const body = await request.json()
    const entryDate = typeof body.entry_date === "string" ? body.entry_date : ""
    const hours = Number(body.hours)
    const note = typeof body.note === "string" ? body.note : null

    if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate) || !isValidCalendarDate(entryDate)) {
      return Response.json({ error: "Invalid entry_date" }, { status: 400 })
    }
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      return Response.json({ error: "Invalid hours" }, { status: 400 })
    }

    const created = await createTimeEntry(Number(taskId), { entry_date: entryDate, hours, note })
    return Response.json(created, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/tasks/:id/time-entries]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create time entry" },
      { status: 500 }
    )
  }
}
