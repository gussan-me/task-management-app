import { describe, it, expect } from "vitest"
import { withTaskParam, encodeAssigneeFilters, decodeAssigneeFilters } from "./url-params"

describe("withTaskParam", () => {
  it("adds the task param while preserving existing params", () => {
    const params = new URLSearchParams("q=foo&assignee=a@x")
    expect(withTaskParam(params, 42)).toBe("q=foo&assignee=a%40x&task=42")
  })

  it("removes the task param when given null, preserving other params", () => {
    const params = new URLSearchParams("q=foo&task=42&assignee=a@x")
    expect(withTaskParam(params, null)).toBe("q=foo&assignee=a%40x")
  })

  it("does not mutate the input URLSearchParams", () => {
    const params = new URLSearchParams("q=foo")
    withTaskParam(params, 1)
    expect(params.toString()).toBe("q=foo")
  })
})

describe("encodeAssigneeFilters / decodeAssigneeFilters", () => {
  it("round-trips a list of emails through comma-joining", () => {
    const list = ["a@x", "b@y"]
    expect(encodeAssigneeFilters(list)).toBe("a@x,b@y")
    expect(decodeAssigneeFilters(encodeAssigneeFilters(list))).toEqual(list)
  })

  it("decodes null/empty to an empty array", () => {
    expect(decodeAssigneeFilters(null)).toEqual([])
    expect(decodeAssigneeFilters("")).toEqual([])
  })
})
