import { listTaskUsers, createTaskUser } from "@/lib/task-users"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const rows = await listTaskUsers()
    const users = rows.map((r: Record<string, any>) => ({
      user_id: r.USER_ID as string,
      email: r.EMAIL as string,
      display_name: r.DISPLAY_NAME as string | null,
    }))
    return Response.json(users)
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/users]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to fetch users" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = typeof body.email === "string" ? body.email.trim() : ""
    const displayName = typeof body.display_name === "string" ? body.display_name.trim() : ""

    if (!email || !email.includes("@")) {
      return Response.json({ error: "Invalid email" }, { status: 400 })
    }
    if (!displayName) {
      return Response.json({ error: "display_name is required" }, { status: 400 })
    }

    await createTaskUser({ email, display_name: displayName })
    return Response.json({ success: true }, { status: 201 })
  } catch (e) {
    console.error(new Date().toISOString(), "[POST /api/users]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to create user" },
      { status: 500 }
    )
  }
}
