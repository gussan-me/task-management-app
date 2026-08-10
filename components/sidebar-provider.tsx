"use client"

import { createContext, useContext, useState } from "react"

interface SidebarValue {
  isOpen: boolean
  toggle: () => void
}

const SidebarContext = createContext<SidebarValue>({ isOpen: true, toggle: () => {} })

export function useSidebar() {
  return useContext(SidebarContext)
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(true)
  return (
    <SidebarContext.Provider value={{ isOpen, toggle: () => setIsOpen((v) => !v) }}>
      {children}
    </SidebarContext.Provider>
  )
}
