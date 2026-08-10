import { getCurrentUser } from "@/lib/tasks"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const { email, user_id } = await getCurrentUser()
    return Response.json({ email, user_id })
  } catch (e) {
    console.error(new Date().toISOString(), "[GET /api/me]", e)
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to get user" },
      { status: 500 }
    )
  }
}
