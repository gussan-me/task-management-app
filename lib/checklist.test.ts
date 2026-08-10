import { describe, it, expect, vi, beforeEach } from "vitest"
import { querySnowflake } from "@/lib/snowflake"
import { createChecklistItem, listChecklistItems, toggleChecklistItem } from "./checklist"

vi.mock("@/lib/snowflake", () => ({ querySnowflake: vi.fn() }))

const mockedQuery = vi.mocked(querySnowflake)

beforeEach(() => {
  mockedQuery.mockReset()
  mockedQuery.mockResolvedValue([])
})

describe("createChecklistItem", () => {
  it("passes the text as a bind value rather than interpolating it into the SQL string", async () => {
    mockedQuery.mockResolvedValueOnce([{ MAX_SORT: 10 }])
    mockedQuery.mockResolvedValueOnce([])

    await createChecklistItem(5, "O'Brien's item")

    const [sql, options] = mockedQuery.mock.calls[1]
    expect(sql).not.toContain("O'Brien's item")
    expect(options?.binds).toEqual(expect.arrayContaining(["O'Brien's item", 5, 20]))
  })
})

describe("listChecklistItems", () => {
  it("scopes to the given task_id via a bind value", async () => {
    await listChecklistItems(5)

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("WHERE task_id = ?")
    expect(options?.binds).toEqual([5])
  })
})

describe("toggleChecklistItem", () => {
  it("embeds the validated boolean as a literal, not a bind", async () => {
    await toggleChecklistItem("check_1", true)

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("is_checked = true")
    expect(options?.binds).toEqual(["check_1"])
  })
})
