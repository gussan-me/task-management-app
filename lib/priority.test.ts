import { describe, it, expect } from "vitest"
import { isPriority, getPriorityConfig, PRIORITY_CONFIG } from "./priority"

describe("isPriority", () => {
  it.each(["high", "medium", "low"])("accepts %s", (value) => {
    expect(isPriority(value)).toBe(true)
  })

  it("rejects unknown values", () => {
    expect(isPriority("urgent")).toBe(false)
    expect(isPriority("")).toBe(false)
  })
})

describe("getPriorityConfig", () => {
  it("returns null for null input", () => {
    expect(getPriorityConfig(null)).toBeNull()
  })

  it("returns null for an invalid value", () => {
    expect(getPriorityConfig("urgent")).toBeNull()
  })

  it("returns the matching config for a valid value", () => {
    expect(getPriorityConfig("high")).toBe(PRIORITY_CONFIG.high)
  })
})
