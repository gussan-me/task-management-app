import { describe, it, expect, vi, beforeEach } from "vitest"
import { querySnowflake } from "@/lib/snowflake"
import { createTaskUser, updateTaskUser, DuplicateEmailError } from "./task-users"

vi.mock("@/lib/snowflake", () => ({ querySnowflake: vi.fn() }))

const mockedQuery = vi.mocked(querySnowflake)

beforeEach(() => {
  mockedQuery.mockReset()
  mockedQuery.mockResolvedValue([])
})

describe("createTaskUser", () => {
  it("generates a user_id and pins login_name to the given email on first insert", async () => {
    await createTaskUser({ email: "a@x.com", display_name: "Alice" })

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).toContain("user_id")
    expect(sql).toContain("login_name")
    expect(sql).toContain("ON u.email = c.email")
    expect(options?.binds?.[0]).toBe("a@x.com")
  })
})

describe("updateTaskUser", () => {
  it("throws DuplicateEmailError when another user already has the new email", async () => {
    mockedQuery.mockResolvedValueOnce([{ "1": 1 }]) // duplicate check hits a row

    await expect(updateTaskUser("user_1", { email: "taken@x.com" })).rejects.toThrow(DuplicateEmailError)
    expect(mockedQuery).toHaveBeenCalledTimes(1)
  })

  it("updates email when no duplicate exists, scoping by user_id (not email)", async () => {
    mockedQuery.mockResolvedValueOnce([]) // duplicate check: no rows
    mockedQuery.mockResolvedValueOnce([]) // update

    await updateTaskUser("user_1", { email: "new@x.com" })

    const [sql, options] = mockedQuery.mock.calls[1]
    expect(sql).toContain("WHERE user_id = ?")
    expect(sql).not.toContain("login_name")
    expect(options?.binds).toEqual(["new@x.com", "user_1"])
  })

  it("does not touch login_name when updating display_name only", async () => {
    await updateTaskUser("user_1", { display_name: "Bob" })

    const [sql, options] = mockedQuery.mock.calls[0]
    expect(sql).not.toContain("email")
    expect(sql).not.toContain("login_name")
    expect(options?.binds).toEqual(["Bob", "user_1"])
  })
})
