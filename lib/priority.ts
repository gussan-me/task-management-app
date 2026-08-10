import { SignalHigh, SignalMedium, SignalLow, type LucideIcon } from "lucide-react"

export const PRIORITIES = ["high", "medium", "low"] as const
export type Priority = (typeof PRIORITIES)[number]

interface PriorityConfig {
  label: string
  icon: LucideIcon
  colorClass: string
}

// Tailwind v4のJITはリテラルのクラス名しか拾わないため、色クラスは動的合成せずここに列挙する
export const PRIORITY_CONFIG: Record<Priority, PriorityConfig> = {
  high: { label: "高", icon: SignalHigh, colorClass: "text-red-600 dark:text-red-400" },
  medium: { label: "中", icon: SignalMedium, colorClass: "text-amber-600 dark:text-amber-400" },
  low: { label: "低", icon: SignalLow, colorClass: "text-slate-500 dark:text-slate-400" },
}

export function isPriority(value: string): value is Priority {
  return (PRIORITIES as readonly string[]).includes(value)
}

export function getPriorityConfig(value: string | null): PriorityConfig | null {
  return value && isPriority(value) ? PRIORITY_CONFIG[value] : null
}
