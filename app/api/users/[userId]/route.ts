import { deleteTaskUser, updateTaskUser, DuplicateEmailError } from "@/lib/task-users"

export const dynamic = "force-dynamic"

export async function PATCH(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { userId } = await params
    const body = await request.json()
    const email = typeof body.email === "string" ? body.email.trim() : undefined
    const displayName = typeof body.display_name === "string" ? body.display_name.trim() : undefined

    if (email !== undefined && !email.includes("@")) {
      return Response.json({ error: "Invalid email" }, { status: 400 })
    }
    if (displayName !== undefined && !displayName) {
      return Response.json({ error: "display_name is required" }, { status: 400 })
    }
    if (email === undefined && displayName === undefined) {
      return Response.json({ error: "No fields to update" }, { status: 400 })
    }

    await updateTaskUser(userId, { email, display_name: displayName })
    return Response.json({ success: true })
  } catch (e) {
    if (e instanceof DuplicateEmailError) {
      return Response.json({ error: e.message }, { status: 409 })
    }
    console.error(new Date().toISOString(), "[PATCH /api/users/:userId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to update user" },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { userId } = await params
    await deleteTaskUser(userId)
    return Response.json({ success: true })
  } catch (e) {
    console.error(new Date().toISOString(), "[DELETE /api/users/:userId]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to delete user" },
      { status: 500 }
    )
  }
}
