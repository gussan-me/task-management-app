import { describe, it, expect } from "vitest"
import { Circle, CircleDot, CircleCheckBig } from "lucide-react"
import { getColorClasses, getStatusIcon, STATUS_COLOR_CLASSES } from "./status-colors"
import type { TaskStatusOption } from "@/types"

describe("getColorClasses", () => {
  it("returns the matching palette for a known color", () => {
    expect(getColorClasses("emerald")).toBe(STATUS_COLOR_CLASSES.emerald)
  })

  it("falls back to slate for an unknown color", () => {
    expect(getColorClasses("mystery")).toBe(STATUS_COLOR_CLASSES.slate)
  })
})

describe("getStatusIcon", () => {
  const statuses: TaskStatusOption[] = [
    { status_id: "todo", label: "Todo", color: "slate", is_done: false, sort_order: 10, wip_limit: null },
    { status_id: "doing", label: "進行中", color: "blue", is_done: false, sort_order: 20, wip_limit: null },
    { status_id: "done", label: "完了", color: "emerald", is_done: true, sort_order: 30, wip_limit: null },
  ]

  it("returns the not-started icon for the leftmost not-done status", () => {
    expect(getStatusIcon(statuses, "todo")).toBe(Circle)
  })

  it("returns the in-progress icon for other not-done statuses", () => {
    expect(getStatusIcon(statuses, "doing")).toBe(CircleDot)
  })

  it("returns the done icon when is_done is true", () => {
    expect(getStatusIcon(statuses, "done")).toBe(CircleCheckBig)
  })

  it("falls back to the default icon for an unknown status id", () => {
    expect(getStatusIcon(statuses, "missing")).toBe(Circle)
  })
})
