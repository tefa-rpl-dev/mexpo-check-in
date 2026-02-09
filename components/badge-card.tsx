"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { CheckCircle2, Mail, Clock, User } from "lucide-react"

export interface ParticipantData {
  uuid: string
  full_name: string
  email: string
  status: string
  role: string
  checked_in_at: string
}

function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

export function BadgeCard({ participant }: { participant: ParticipantData }) {
  const roleBgClass =
    participant.role === "TENANT"
      ? "bg-primary text-primary-foreground"
      : "bg-secondary text-secondary-foreground"

  return (
    <div className="print-badge">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden">
        {/* Header band */}
        <div className="bg-primary px-6 py-5 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <span className="text-xl font-bold text-primary-foreground tracking-tight">M</span>
            <span className="text-xl font-bold text-primary-foreground tracking-tight">EXPO</span>
          </div>
          <p className="text-primary-foreground/80 text-xs font-medium tracking-wide uppercase">
            Event Day Check-In Badge
          </p>
        </div>

        {/* Body */}
        <div className="px-6 py-6 flex flex-col items-center gap-5">
          {/* Name */}
          <div className="text-center">
            <h2 className="text-2xl font-bold text-card-foreground text-balance leading-tight">
              {participant.full_name}
            </h2>
          </div>

          {/* Role badge */}
          <Badge
            className={cn(
              "px-5 py-1.5 text-sm font-bold rounded-full",
              roleBgClass
            )}
          >
            {participant.role}
          </Badge>

          {/* Details */}
          <div className="w-full space-y-3 pt-2 border-t border-border">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-card-foreground">{participant.email}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <User className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-card-foreground">ID: {participant.uuid.slice(0, 8)}...</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
              <span className="text-success font-semibold">{participant.status}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-card-foreground">{formatDateTime(participant.checked_in_at)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-muted/50 px-6 py-3 text-center">
          <p className="text-xs text-muted-foreground">
            This badge confirms your attendance at MEXPO
          </p>
        </div>
      </div>
    </div>
  )
}
