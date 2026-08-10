import { describe, it, expect, vi, beforeEach } from "vitest"
import { querySnowflake } from "@/lib/snowflake"
import { createTag, attachTag, detachTag, listTags } from "./tags"

vi.mock("@/lib/snowflake", () => ({ querySnowflake: vi.fn() }))

const mockedQuery = vi.mocked(querySnowflake)

beforeEach(() => {
  mockedQuery.mockReset()
  mockedQuery.mockResolvedValue([])
})

describe("createTag", () => {
  it("passes the label as a bind value rather than interpolating it into the SQL string", async () => {
    await createTag({ label: "O'Brien's tag", color: "blue" })

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).not.toContain("O'Brien's tag")
    expect(sql).toContain("VALUES (?, ?, ?)")
    expect(options?.binds).toEqual(expect.arrayContaining(["O'Brien's tag", "blue"]))
  })
})

describe("listTags", () => {
  it("excludes soft-deleted tags", async () => {
    await listTags()

    const sql = mockedQuery.mock.calls[0][0] as string
    expect(sql).toContain("WHERE deleted_at IS NULL")
  })
})

describe("attachTag", () => {
  it("is an idempotent insert that no-ops if the link already exists, binding task/tag ids", async () => {
    await attachTag(42, "tag_abc")

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("INSERT INTO")
    expect(sql).toContain("WHERE NOT EXISTS")
    expect(options?.binds).toEqual([42, "tag_abc", 42, "tag_abc"])
  })
})

describe("detachTag", () => {
  it("deletes exactly the given task/tag link via bind values", async () => {
    await detachTag(42, "tag_abc")

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("DELETE FROM")
    expect(sql).toContain("task_id = ? AND tag_id = ?")
    expect(options?.binds).toEqual([42, "tag_abc"])
  })
})
