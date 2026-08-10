"use client"

import { createContext, useContext, useState, useCallback } from "react"

interface ToastItem {
  id: number
  message: string
}

interface ToastContextValue {
  showError: (message: string) => void
}

const ToastContext = createContext<ToastContextValue>({ showError: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

let nextToastId = 0

/**
 * 操作失敗時にユーザーへ視覚的に通知するための最小限のトースト。
 * これまで多くの失敗パスがconsole.error止まりで、ユーザーからは「押しても何も起きない」
 * ように見えていたため導入した
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const showError = useCallback((message: string) => {
    const id = nextToastId++
    setToasts((prev) => [...prev, { id, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  return (
    <ToastContext.Provider value={{ showError }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto rounded-md bg-destructive text-destructive-foreground px-4 py-2.5 text-sm shadow-lg max-w-sm"
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
