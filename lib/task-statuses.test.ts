import { describe, it, expect, vi, beforeEach } from "vitest"
import { querySnowflake } from "@/lib/snowflake"
import { moveStatus, updateStatus } from "./task-statuses"

vi.mock("@/lib/snowflake", () => ({ querySnowflake: vi.fn() }))

const mockedQuery = vi.mocked(querySnowflake)

const rows = [
  { STATUS_ID: "todo", LABEL: "Todo", COLOR: "slate", IS_DONE: false, SORT_ORDER: 10 },
  { STATUS_ID: "doing", LABEL: "進行中", COLOR: "blue", IS_DONE: false, SORT_ORDER: 20 },
  { STATUS_ID: "done", LABEL: "完了", COLOR: "emerald", IS_DONE: true, SORT_ORDER: 30 },
]

beforeEach(() => {
  mockedQuery.mockReset()
})

describe("moveStatus", () => {
  it("swaps sort_order with the adjacent column in a single atomic UPDATE, via positional binds", async () => {
    mockedQuery.mockResolvedValueOnce(rows) // listStatuses() read inside moveStatus
    mockedQuery.mockResolvedValueOnce([]) // the swap UPDATE

    await moveStatus("doing", "left")

    expect(mockedQuery).toHaveBeenCalledTimes(2)
    const [updateSql, options] = mockedQuery.mock.calls[1]
    expect(updateSql).toContain("SET sort_order = CASE status_id")
    expect(updateSql).toContain("WHEN ? THEN ?")
    expect(updateSql).toContain("WHERE status_id IN (?, ?)")
    // a = "doing" (sort 20), b = "todo" (sort 10) — bind order must stay in lockstep with the ? placeholders
    expect(options?.binds).toEqual(["doing", 10, "todo", 20, "doing", "todo"])
  })

  it("does nothing when moving the leftmost column further left", async () => {
    mockedQuery.mockResolvedValueOnce(rows)

    await moveStatus("todo", "left")

    expect(mockedQuery).toHaveBeenCalledTimes(1)
  })

  it("does nothing when moving the rightmost column further right", async () => {
    mockedQuery.mockResolvedValueOnce(rows)

    await moveStatus("done", "right")

    expect(mockedQuery).toHaveBeenCalledTimes(1)
  })

  it("does nothing when the status id does not exist", async () => {
    mockedQuery.mockResolvedValueOnce(rows)

    await moveStatus("missing", "right")

    expect(mockedQuery).toHaveBeenCalledTimes(1)
  })
})

describe("updateStatus wip_limit handling", () => {
  it("binds a numeric wip_limit as a positional value", async () => {
    mockedQuery.mockResolvedValueOnce([])

    await updateStatus("doing", { wip_limit: 3 })

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("wip_limit = ?")
    expect(options?.binds).toEqual([3, "doing"])
  })

  it("sets wip_limit to NULL as a literal (not bound) when clearing the limit", async () => {
    mockedQuery.mockResolvedValueOnce([])

    await updateStatus("doing", { wip_limit: null })

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("wip_limit = NULL")
    expect(options?.binds).toEqual(["doing"])
  })
})
