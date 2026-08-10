import { Suspense } from "react"
import { GanttChart } from "@/components/GanttChart"

export const dynamic = "force-dynamic"

export default function GanttPage() {
  return (
    <Suspense fallback={null}>
      <GanttChart />
    </Suspense>
  )
}
