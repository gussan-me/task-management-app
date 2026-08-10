import type { Metadata } from "next"
import type React from "react"
import { Suspense } from "react"
import { ThemeProvider } from "@/components/theme-provider"
import { ToastProvider } from "@/components/toast-provider"
import { QueryProvider } from "@/components/query-provider"
import { StatusesProvider } from "@/components/statuses-provider"
import { EpicsProvider } from "@/components/epics-provider"
import { TagsProvider } from "@/components/tags-provider"
import { TaskFiltersProvider } from "@/components/task-filters-provider"
import { SidebarProvider } from "@/components/sidebar-provider"
import { TasksRefreshProvider } from "@/components/tasks-refresh-provider"
import { APP_TITLE, LOGO_SRC } from "@/lib/constants"
import { NavBar } from "@/components/NavBar"
import { Sidebar } from "@/components/Sidebar"
import "./globals.css"

export const metadata: Metadata = {
  title: APP_TITLE,
  description: "カンバン・サブタスク・ガントチャートで管理するタスク管理アプリ",
  icons: { icon: LOGO_SRC },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          <ToastProvider>
            <QueryProvider>
              <TasksRefreshProvider>
                <StatusesProvider>
                  <EpicsProvider>
                    <TagsProvider>
                      <Suspense fallback={null}>
                        <TaskFiltersProvider>
                          <SidebarProvider>
                            <NavBar />
                            <div className="flex">
                              <Sidebar />
                              <main className="flex-1 min-w-0">{children}</main>
                            </div>
                          </SidebarProvider>
                        </TaskFiltersProvider>
                      </Suspense>
                    </TagsProvider>
                  </EpicsProvider>
                </StatusesProvider>
              </TasksRefreshProvider>
            </QueryProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
