import { deleteTimeEntry } from "@/lib/time-entries"

export const dynamic = "force-dynamic"

export async function DELETE(_request: Request, { params }: { params: Promise<{ entryId: string }> }) {
  try {
    const { entryId } = await params
    await deleteTimeEntry(entryId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/tasks/:id/time-entries/:entryId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete time entry" },
      { status: 500 }
    )
  }
}
