import { cn } from "@/lib/utils"

interface AvatarProps {
  name: string | null
  className?: string
}

const PALETTE = [
  "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
]

function colorFor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

export function Avatar({ name, className }: AvatarProps) {
  const initial = name?.trim()?.[0]?.toUpperCase() ?? "?"
  return (
    <span
      className={cn(
        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
        name ? colorFor(name) : "bg-muted text-muted-foreground",
        className
      )}
      title={name ?? "未割当"}
    >
      {initial}
    </span>
  )
}
