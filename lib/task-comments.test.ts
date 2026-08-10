import { describe, it, expect, vi, beforeEach } from "vitest"
import { querySnowflake } from "@/lib/snowflake"
import { listComments, createComment, updateComment, deleteComment } from "./task-comments"

vi.mock("@/lib/snowflake", () => ({ querySnowflake: vi.fn() }))

const mockedQuery = vi.mocked(querySnowflake)

beforeEach(() => {
  mockedQuery.mockReset()
  mockedQuery.mockResolvedValue([])
})

describe("listComments", () => {
  it("joins on author_user_id when present, falling back to author_email for legacy rows", async () => {
    await listComments(1)
    const [sql] = mockedQuery.mock.calls[0]
    expect(sql).toContain("u.user_id = c.author_user_id")
    expect(sql).toContain("u.email = c.author_email")
  })
})

describe("createComment", () => {
  it("resolves author_user_id via login_name, not email", async () => {
    await createComment(1, "hello")
    const [sql] = mockedQuery.mock.calls[0]
    expect(sql).toContain("author_user_id")
    expect(sql).toContain("WHERE login_name = CURRENT_USER()")
  })
})

describe("updateComment / deleteComment", () => {
  it("authorizes via author_user_id first, falling back to author_email for legacy rows", async () => {
    await updateComment("comment_1", "new body")
    const [updateSql] = mockedQuery.mock.calls[0]
    expect(updateSql).toContain("author_user_id = (SELECT user_id FROM")
    expect(updateSql).toContain("author_user_id IS NULL AND author_email = CURRENT_USER()")

    await deleteComment("comment_1")
    const [deleteSql] = mockedQuery.mock.calls[1]
    expect(deleteSql).toContain("author_user_id = (SELECT user_id FROM")
    expect(deleteSql).toContain("author_user_id IS NULL AND author_email = CURRENT_USER()")
  })
})
