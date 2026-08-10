import { describe, it, expect, vi, beforeEach } from "vitest"
import { querySnowflake } from "@/lib/snowflake"
import { createTimeEntry, listTimeEntries } from "./time-entries"

vi.mock("@/lib/snowflake", () => ({ querySnowflake: vi.fn() }))

const mockedQuery = vi.mocked(querySnowflake)

beforeEach(() => {
  mockedQuery.mockReset()
  mockedQuery.mockResolvedValue([])
})

describe("createTimeEntry", () => {
  it("omits the note column when not provided, rather than binding null", async () => {
    await createTimeEntry(5, { entry_date: "2026-08-10", hours: 2.5 })

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).not.toContain("note")
    expect(options?.binds).toHaveLength(4)
  })

  it("includes the note column and passes it as a bind value when provided", async () => {
    await createTimeEntry(5, { entry_date: "2026-08-10", hours: 2.5, note: "O'Brien's note" })

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("note")
    expect(sql).not.toContain("O'Brien's note")
    expect(options?.binds).toEqual(expect.arrayContaining(["O'Brien's note"]))
  })
})

describe("listTimeEntries", () => {
  it("scopes to the given task_id via a bind value", async () => {
    await listTimeEntries(5)

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("WHERE task_id = ?")
    expect(options?.binds).toEqual([5])
  })
})
