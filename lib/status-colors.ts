import { Circle, CircleDot, CircleCheckBig, type LucideIcon } from "lucide-react"
import type { TaskStatusOption } from "@/types"

export const STATUS_COLORS = ["slate", "amber", "emerald", "blue", "violet", "rose", "cyan", "orange"] as const
export type StatusColor = (typeof STATUS_COLORS)[number]

interface ColorClasses {
  /** カラム見出しなどのアイコン色 */
  dotClass: string
  /** Badge用の背景・文字・枠色 */
  badgeClass: string
  /** 色選択UIのスウォッチ用の塗り */
  swatchClass: string
}

// Tailwind v4のJITはリテラルのクラス名しか拾わないため、色クラスは動的合成せずここに列挙する
export const STATUS_COLOR_CLASSES: Record<StatusColor, ColorClasses> = {
  slate: {
    dotClass: "text-slate-400",
    badgeClass: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
    swatchClass: "bg-slate-400",
  },
  amber: {
    dotClass: "text-amber-500",
    badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    swatchClass: "bg-amber-500",
  },
  emerald: {
    dotClass: "text-emerald-500",
    badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    swatchClass: "bg-emerald-500",
  },
  blue: {
    dotClass: "text-blue-500",
    badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    swatchClass: "bg-blue-500",
  },
  violet: {
    dotClass: "text-violet-500",
    badgeClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    swatchClass: "bg-violet-500",
  },
  rose: {
    dotClass: "text-rose-500",
    badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    swatchClass: "bg-rose-500",
  },
  cyan: {
    dotClass: "text-cyan-500",
    badgeClass: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
    swatchClass: "bg-cyan-500",
  },
  orange: {
    dotClass: "text-orange-500",
    badgeClass: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
    swatchClass: "bg-orange-500",
  },
}

function isStatusColor(color: string): color is StatusColor {
  return (STATUS_COLORS as readonly string[]).includes(color)
}

export function getColorClasses(color: string): ColorClasses {
  return isStatusColor(color) ? STATUS_COLOR_CLASSES[color] : STATUS_COLOR_CLASSES.slate
}

/**
 * is_done=true → 完了アイコン。is_done=false のうち sort_order 最小（一番左）→ 未着手アイコン。
 * それ以外の未完了ステータス → 進行中アイコン。既存3ステータス(Todo/進行中/完了)の見た目を再現する式。
 */
export function getStatusIcon(statuses: TaskStatusOption[], statusId: string): LucideIcon {
  const status = statuses.find((s) => s.status_id === statusId)
  if (!status) return Circle
  if (status.is_done) return CircleCheckBig

  const firstNotDone = [...statuses]
    .filter((s) => !s.is_done)
    .sort((a, b) => a.sort_order - b.sort_order)[0]

  return firstNotDone?.status_id === statusId ? Circle : CircleDot
}
