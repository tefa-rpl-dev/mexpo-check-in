"use client"

import { cn } from "@/lib/utils"

type AppStatus = "ready" | "scanning" | "validating" | "success" | "error" | "printing"

const statusConfig: Record<AppStatus, { label: string; className: string }> = {
  ready: {
    label: "Ready",
    className: "bg-muted text-muted-foreground",
  },
  scanning: {
    label: "Scanning",
    className: "bg-primary/10 text-primary",
  },
  validating: {
    label: "Validating",
    className: "bg-warning/10 text-warning",
  },
  success: {
    label: "Approved",
    className: "bg-success/10 text-success",
  },
  error: {
    label: "Error",
    className: "bg-destructive/10 text-destructive",
  },
  printing: {
    label: "Printing",
    className: "bg-primary/10 text-primary",
  },
}

export function CheckinHeader({ status }: { status: AppStatus }) {
  const config = statusConfig[status]

  return (
    <header className="no-print flex items-center justify-between px-6 py-4">
      <div className="flex items-center gap-2">
        <span className="text-2xl font-bold tracking-tight text-primary">M</span>
        <span className="text-2xl font-bold tracking-tight text-foreground">EXPO</span>
        <span className="text-lg font-medium text-muted-foreground ml-1">Check-In</span>
      </div>
      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
          config.className
        )}
      >
        <span
          className={cn("h-2 w-2 rounded-full", {
            "bg-muted-foreground": status === "ready",
            "bg-primary animate-pulse": status === "scanning" || status === "printing",
            "bg-warning animate-pulse": status === "validating",
            "bg-success": status === "success",
            "bg-destructive": status === "error",
          })}
        />
        {config.label}
      </div>
    </header>
  )
}
