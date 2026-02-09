"use client"

import React from "react"

import { CheckCircle2, XCircle, Loader2, QrCode } from "lucide-react"
import { cn } from "@/lib/utils"

type FeedbackStatus = "ready" | "validating" | "success" | "error"

interface StatusFeedbackProps {
  status: FeedbackStatus
  message?: string
}

const statusConfig: Record<
  FeedbackStatus,
  { icon: React.ElementType; label: string; className: string }
> = {
  ready: {
    icon: QrCode,
    label: "Ready to Scan",
    className: "text-muted-foreground bg-muted/60",
  },
  validating: {
    icon: Loader2,
    label: "Validating Participant...",
    className: "text-primary bg-primary/5",
  },
  success: {
    icon: CheckCircle2,
    label: "Approved",
    className: "text-success bg-success/5",
  },
  error: {
    icon: XCircle,
    label: "Error",
    className: "text-destructive bg-destructive/5",
  },
}

export function StatusFeedback({ status, message }: StatusFeedbackProps) {
  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl px-5 py-3 text-sm font-medium transition-all",
        config.className
      )}
    >
      <Icon
        className={cn("h-5 w-5 shrink-0", {
          "animate-spin": status === "validating",
        })}
      />
      <span>{message || config.label}</span>
    </div>
  )
}
