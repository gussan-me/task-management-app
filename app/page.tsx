import { Suspense } from "react"
import { KanbanBoard } from "@/components/KanbanBoard"

export const dynamic = "force-dynamic"

export default function KanbanPage() {
  return (
    <Suspense fallback={null}>
      <KanbanBoard />
    </Suspense>
  )
}
