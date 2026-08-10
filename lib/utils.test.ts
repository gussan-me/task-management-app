import { describe, it, expect } from "vitest"
import { isOverdue, formatRelativeTime, isValidCalendarDate } from "./utils"

function daysFromToday(offset: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

describe("isOverdue", () => {
  it("returns false when end_date is null", () => {
    expect(isOverdue(null, false)).toBe(false)
  })

  it("returns false when the task is already done, even if past due", () => {
    expect(isOverdue(daysFromToday(-3), true)).toBe(false)
  })

  it("returns true when end_date is in the past and not done", () => {
    expect(isOverdue(daysFromToday(-1), false)).toBe(true)
  })

  it("returns false when end_date is today", () => {
    expect(isOverdue(daysFromToday(0), false)).toBe(false)
  })

  it("returns false when end_date is in the future", () => {
    expect(isOverdue(daysFromToday(2), false)).toBe(false)
  })
})

describe("isValidCalendarDate", () => {
  it("accepts a real calendar date", () => {
    expect(isValidCalendarDate("2026-08-10")).toBe(true)
  })

  it("rejects an out-of-range month", () => {
    expect(isValidCalendarDate("2026-13-01")).toBe(false)
  })

  it("rejects an out-of-range day for the given month", () => {
    expect(isValidCalendarDate("2026-02-30")).toBe(false)
  })

  it("accepts Feb 29 on a leap year and rejects it on a non-leap year", () => {
    expect(isValidCalendarDate("2028-02-29")).toBe(true)
    expect(isValidCalendarDate("2026-02-29")).toBe(false)
  })
})

describe("formatRelativeTime", () => {
  it("returns たった今 for a timestamp under a minute old", () => {
    expect(formatRelativeTime(new Date().toISOString())).toBe("たった今")
  })

  it("returns a minutes-ago label under an hour old", () => {
    const d = new Date(Date.now() - 5 * 60_000)
    expect(formatRelativeTime(d.toISOString())).toBe("5分前")
  })

  it("returns an hours-ago label under a day old", () => {
    const d = new Date(Date.now() - 3 * 60 * 60_000)
    expect(formatRelativeTime(d.toISOString())).toBe("3時間前")
  })

  it("returns a days-ago label under a week old", () => {
    const d = new Date(Date.now() - 2 * 24 * 60 * 60_000)
    expect(formatRelativeTime(d.toISOString())).toBe("2日前")
  })

  it("returns an ISO date once a week or older", () => {
    const d = new Date(Date.now() - 10 * 24 * 60 * 60_000)
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    expect(formatRelativeTime(d.toISOString())).toBe(expected)
  })
})
