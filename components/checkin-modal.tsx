"use client"

import { useEffect, useRef, useCallback, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CheckCircle2, Mail, Clock, User, Printer, X } from "lucide-react"
import type { ParticipantData } from "@/components/badge-card"

interface CheckinModalProps {
  participant: ParticipantData
  open: boolean
  onClose: () => void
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

export function CheckinModal({ participant, open, onClose }: CheckinModalProps) {
  const [hasAutoPrinted, setHasAutoPrinted] = useState(false)
  const modalRef = useRef<HTMLDivElement>(null)

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  // Auto-print once when modal opens with data
  useEffect(() => {
    if (open && participant && !hasAutoPrinted) {
      const timer = setTimeout(() => {
        handlePrint()
        setHasAutoPrinted(true)
      }, 600)
      return () => clearTimeout(timer)
    }
  }, [open, participant, hasAutoPrinted, handlePrint])

  // Reset auto-print flag when modal closes
  useEffect(() => {
    if (!open) {
      setHasAutoPrinted(false)
    }
  }, [open])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const roleBgClass =
    participant.role === "TENANT"
      ? "bg-primary text-primary-foreground"
      : "bg-secondary text-secondary-foreground"

  return (
    <>
      {/* Fullscreen backdrop overlay */}
      <div
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 backdrop-blur-md animate-in fade-in duration-200"
        onClick={onClose}
        role="presentation"
      >
        {/* Modal card - prevent click propagation */}
        <div
          ref={modalRef}
          className="no-print relative w-full max-w-[460px] mx-4 animate-in zoom-in-95 fade-in duration-300"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={`Check-in confirmed for ${participant.full_name}`}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute -top-3 -right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-card text-card-foreground shadow-lg border border-border hover:bg-muted transition-colors"
            type="button"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Success indicator */}
          <div className="flex justify-center mb-4">
            <div className="flex items-center gap-2 rounded-full bg-success/15 px-5 py-2 text-success text-sm font-bold shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
              Check-In Confirmed
            </div>
          </div>

          {/* Badge card (also the print target) */}
          <div className="print-badge-content rounded-2xl border border-border bg-card text-card-foreground shadow-2xl overflow-hidden">
            {/* Header band */}
            <div className="bg-primary px-6 py-5 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <span className="text-xl font-bold text-primary-foreground tracking-tight">M</span>
                <span className="text-xl font-bold text-primary-foreground/80 tracking-tight">EXPO</span>
              </div>
              <p className="text-primary-foreground/70 text-xs font-medium tracking-widest uppercase">
                Event Day Check-In Badge
              </p>
            </div>

            {/* Body */}
            <div className="px-6 py-6 flex flex-col items-center gap-4">
              {/* Name - VERY LARGE */}
              <h2 className="text-3xl font-extrabold text-card-foreground text-center text-balance leading-tight">
                {participant.full_name}
              </h2>

              {/* Role badge */}
              <Badge
                className={cn(
                  "px-6 py-1.5 text-sm font-bold rounded-full",
                  roleBgClass
                )}
              >
                {participant.role}
              </Badge>

              {/* Details */}
              <div className="w-full space-y-3 pt-4 border-t border-border">
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-card-foreground">{participant.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <User className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-card-foreground">
                    {"ID: "}
                    {participant.uuid.slice(0, 8)}
                    {"..."}
                  </span>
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

          {/* Action buttons below card */}
          <div className="no-print flex items-center justify-center gap-3 mt-5">
            <Button
              onClick={handlePrint}
              className="rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print Again
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="rounded-xl px-6 py-3 text-sm font-semibold bg-card text-card-foreground border-border hover:bg-muted"
            >
              Scan Next
            </Button>
          </div>
        </div>
      </div>

      {/* Print-only: renders badge content without modal chrome */}
      <div className="print-only hidden">
        <div className="print-badge">
          <div className="print-badge-content rounded-2xl border border-border bg-card text-card-foreground overflow-hidden" style={{ width: "400px" }}>
            <div style={{ backgroundColor: "#3B6FF5", padding: "20px", textAlign: "center" }}>
              <div style={{ fontSize: "20px", fontWeight: 700, color: "white" }}>MEXPO</div>
              <p style={{ fontSize: "11px", fontWeight: 500, color: "rgba(255,255,255,0.7)", letterSpacing: "2px", textTransform: "uppercase" }}>
                Event Day Check-In Badge
              </p>
            </div>
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
              <h2 style={{ fontSize: "26px", fontWeight: 800, textAlign: "center" }}>{participant.full_name}</h2>
              <span style={{ display: "inline-block", padding: "4px 20px", borderRadius: "999px", fontSize: "13px", fontWeight: 700, backgroundColor: participant.role === "TENANT" ? "#3B6FF5" : "#E2E8F0", color: participant.role === "TENANT" ? "white" : "#1E293B" }}>
                {participant.role}
              </span>
              <div style={{ width: "100%", borderTop: "1px solid #E2E8F0", paddingTop: "12px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
                <div>{participant.email}</div>
                <div style={{ color: "#22C55E", fontWeight: 600 }}>{participant.status}</div>
                <div>{formatDateTime(participant.checked_in_at)}</div>
              </div>
            </div>
            <div style={{ backgroundColor: "#F8FAFC", padding: "12px", textAlign: "center", fontSize: "11px", color: "#64748B" }}>
              This badge confirms your attendance at MEXPO
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
