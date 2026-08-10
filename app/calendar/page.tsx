import { Suspense } from "react"
import { CalendarView } from "@/components/CalendarView"

export const dynamic = "force-dynamic"

export default function CalendarPage() {
  return (
    <Suspense fallback={null}>
      <CalendarView />
    </Suspense>
  )
}
