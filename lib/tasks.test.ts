import { describe, it, expect, vi, beforeEach } from "vitest"
import { querySnowflake } from "@/lib/snowflake"
import { createSubtask, getTaskDetail, getDependsOnTaskId, duplicateTask, updateTaskFields, getCurrentUser, createTask, getTaskDateRange } from "./tasks"

vi.mock("@/lib/snowflake", () => ({ querySnowflake: vi.fn() }))

const mockedQuery = vi.mocked(querySnowflake)

beforeEach(() => {
  mockedQuery.mockReset()
  mockedQuery.mockResolvedValue([])
})

describe("createSubtask", () => {
  it("inserts with parent_task_id and depends_on_task_id both bound to the parent, computing sort_order scoped by status only", async () => {
    mockedQuery.mockResolvedValueOnce([{ MAX_SORT: 20 }])
    mockedQuery.mockResolvedValueOnce([{ MAX_ID: 99 }])
    mockedQuery.mockResolvedValueOnce([])

    const result = await createSubtask(5, "O'Brien's subtask", "todo")

    const [maxSortSql] = mockedQuery.mock.calls[0]
    expect(maxSortSql).not.toContain("parent_task_id")

    const [insertSql, options] = mockedQuery.mock.calls[2]
    expect(insertSql).not.toContain("O'Brien's subtask")
    expect(insertSql).toContain("parent_task_id")
    expect(insertSql).toContain("depends_on_task_id")
    expect(options?.binds).toEqual([100, "O'Brien's subtask", "todo", 30, 5, 5])
    expect(result.depends_on_task_id).toBe(5)
  })
})

describe("getTaskDetail", () => {
  it("matches the IN (?, ...) placeholder count to the bind array length when looking up subtask tags", async () => {
    mockedQuery.mockResolvedValueOnce([{ TASK_ID: 1, TITLE: "parent" }])
    mockedQuery.mockResolvedValueOnce([
      { TASK_ID: 10, TITLE: "sub1" },
      { TASK_ID: 11, TITLE: "sub2" },
    ])
    mockedQuery.mockResolvedValueOnce([{ TASK_ID: 10, TAG_ID: "tag_a" }])

    await getTaskDetail(1)

    const [sql, options] = mockedQuery.mock.calls[2]
    const placeholderCount = (sql.match(/\?/g) ?? []).length
    expect(placeholderCount).toBe(options?.binds?.length)
    expect(options?.binds).toEqual([10, 11])
  })

  it("skips the tag lookup query entirely when there are no subtasks", async () => {
    mockedQuery.mockResolvedValueOnce([{ TASK_ID: 1, TITLE: "parent" }])
    mockedQuery.mockResolvedValueOnce([])

    await getTaskDetail(1)

    expect(mockedQuery).toHaveBeenCalledTimes(2)
  })
})

describe("duplicateTask", () => {
  it("omits null fields from the INSERT column list instead of binding null", async () => {
    mockedQuery.mockResolvedValueOnce([{ TITLE: "O'Brien's task", STATUS: "todo", ASSIGNEE: null, EPIC_ID: null, PRIORITY: null, PARENT_TASK_ID: null }])
    mockedQuery.mockResolvedValueOnce([]) // tag rows
    mockedQuery.mockResolvedValueOnce([{ MAX_SORT: 20 }])
    mockedQuery.mockResolvedValueOnce([{ MAX_ID: 99 }])
    mockedQuery.mockResolvedValueOnce([]) // insert

    const result = await duplicateTask(5)

    const [insertSql, options] = mockedQuery.mock.calls[4]
    expect(insertSql).not.toContain("assignee")
    expect(insertSql).not.toContain("epic_id")
    expect(insertSql).not.toContain("priority")
    expect(insertSql).not.toContain("parent_task_id")
    expect(insertSql).not.toContain("O'Brien's task")
    expect(options?.binds).toEqual([100, "（コピー）O'Brien's task", "todo", 30])
    expect(result).toEqual({ task_id: 100, title: "（コピー）O'Brien's task", status: "todo" })
  })

  it("includes present fields and copies tags via separate inserts", async () => {
    mockedQuery.mockResolvedValueOnce([{ TITLE: "task", STATUS: "todo", ASSIGNEE: "a@x", EPIC_ID: "epic_1", PRIORITY: "high", PARENT_TASK_ID: null }])
    mockedQuery.mockResolvedValueOnce([{ TAG_ID: "tag_a" }, { TAG_ID: "tag_b" }])
    mockedQuery.mockResolvedValueOnce([{ MAX_SORT: 0 }])
    mockedQuery.mockResolvedValueOnce([{ MAX_ID: 0 }])
    mockedQuery.mockResolvedValueOnce([]) // insert task
    mockedQuery.mockResolvedValueOnce([]) // insert tag_a
    mockedQuery.mockResolvedValueOnce([]) // insert tag_b

    await duplicateTask(5)

    const [insertSql, insertOptions] = mockedQuery.mock.calls[4]
    expect(insertSql).toContain("assignee")
    expect(insertSql).toContain("epic_id")
    expect(insertSql).toContain("priority")
    expect(insertOptions?.binds).toEqual([1, "（コピー）task", "todo", 10, "a@x", "epic_1", "high"])

    expect(mockedQuery.mock.calls[5][1]?.binds).toEqual([1, "tag_a"])
    expect(mockedQuery.mock.calls[6][1]?.binds).toEqual([1, "tag_b"])
  })

  it("keeps a duplicated subtask under the same parent instead of promoting it to a top-level task", async () => {
    mockedQuery.mockResolvedValueOnce([
      { TITLE: "sub", STATUS: "todo", ASSIGNEE: null, EPIC_ID: null, PRIORITY: null, PARENT_TASK_ID: 7 },
    ])
    mockedQuery.mockResolvedValueOnce([]) // tag rows
    mockedQuery.mockResolvedValueOnce([{ MAX_SORT: 0 }])
    mockedQuery.mockResolvedValueOnce([{ MAX_ID: 0 }])
    mockedQuery.mockResolvedValueOnce([]) // insert

    await duplicateTask(5)

    const [insertSql, options] = mockedQuery.mock.calls[4]
    expect(insertSql).toContain("parent_task_id")
    expect(options?.binds).toEqual([1, "（コピー）sub", "todo", 10, 7])
  })
})

describe("getDependsOnTaskId", () => {
  it("returns the numeric depends_on_task_id when set", async () => {
    mockedQuery.mockResolvedValueOnce([{ DEPENDS_ON_TASK_ID: 7 }])
    await expect(getDependsOnTaskId(1)).resolves.toBe(7)
  })

  it("returns null when unset", async () => {
    mockedQuery.mockResolvedValueOnce([{ DEPENDS_ON_TASK_ID: null }])
    await expect(getDependsOnTaskId(1)).resolves.toBeNull()
  })
})

describe("updateTaskFields", () => {
  it("binds a non-null description as a parameter", async () => {
    await updateTaskFields(1, { description: "詳細な概要" })
    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("description = ?")
    expect(options?.binds).toEqual(["詳細な概要", 1])
  })

  it("clears the description with a literal NULL instead of binding it", async () => {
    await updateTaskFields(1, { description: null })
    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("description = NULL")
    expect(options?.binds).toEqual([1])
  })

  it("leaves description untouched when omitted", async () => {
    await updateTaskFields(1, { title: "new title" })
    const [sql] = mockedQuery.mock.calls[0]
    expect(sql).not.toContain("description")
  })
})

describe("getCurrentUser", () => {
  it("correlates on the immutable login_name, not the editable email, so renames don't create duplicate rows", async () => {
    mockedQuery.mockResolvedValueOnce([{ LOGIN_NAME: "a@x.com" }])
    mockedQuery.mockResolvedValueOnce([]) // merge
    mockedQuery.mockResolvedValueOnce([{ EMAIL: "renamed@x.com", USER_ID: "user_abc" }])

    const result = await getCurrentUser()

    const [mergeSql] = mockedQuery.mock.calls[1]
    expect(mergeSql).toContain("ON u.login_name = c.login_name")
    expect(mergeSql).not.toContain("ON u.email = c.email")
    expect(result).toEqual({ email: "renamed@x.com", user_id: "user_abc" })
  })

  it("returns nulls without merging when there is no current login", async () => {
    mockedQuery.mockResolvedValueOnce([{ LOGIN_NAME: null }])
    const result = await getCurrentUser()
    expect(result).toEqual({ email: null, user_id: null })
    expect(mockedQuery).toHaveBeenCalledTimes(1)
  })
})

describe("createTask", () => {
  it("resolves owner_user_id via login_name, not email", async () => {
    mockedQuery.mockResolvedValueOnce([{ MAX_SORT: 0 }])
    mockedQuery.mockResolvedValueOnce([{ MAX_ID: 0 }])
    mockedQuery.mockResolvedValueOnce([]) // insert

    await createTask({ title: "task", status: "todo" })

    const [insertSql] = mockedQuery.mock.calls[2]
    expect(insertSql).toContain("WHERE login_name = CURRENT_USER()")
  })
})

describe("getTaskDateRange", () => {
  it("normalizes Date objects returned by the driver to YYYY-MM-DD strings", async () => {
    mockedQuery.mockResolvedValueOnce([
      { START_DATE: new Date("2026-08-01T00:00:00.000Z"), END_DATE: new Date("2026-08-10T00:00:00.000Z") },
    ])
    await expect(getTaskDateRange(1)).resolves.toEqual({ start_date: "2026-08-01", end_date: "2026-08-10" })
  })

  it("returns nulls when the dates are unset", async () => {
    mockedQuery.mockResolvedValueOnce([{ START_DATE: null, END_DATE: null }])
    await expect(getTaskDateRange(1)).resolves.toEqual({ start_date: null, end_date: null })
  })
})
