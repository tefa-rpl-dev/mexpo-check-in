"use client"

import { useEffect, useRef, useCallback, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CheckCircle2, Mail, Clock, User, Printer, X } from "lucide-react"
import type { ParticipantData } from "@/components/badge-card"

interface CheckinModalProps {
  participant: ParticipantData
  rawQrPayload: string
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

function QrCodeCanvas({ value, size = 180 }: { value: string; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !value) return

    // Dynamic import to keep the encoder tree-shakeable
    import("@/lib/qr-encode").then(({ generateQR }) => {
      const canvas = canvasRef.current
      if (!canvas) return

      const modules = generateQR(value)
      const moduleCount = modules.length
      const margin = 2 // quiet-zone in modules
      const total = moduleCount + margin * 2
      const scale = size / total

      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      // White background
      ctx.fillStyle = "#FFFFFF"
      ctx.fillRect(0, 0, size, size)

      // Draw dark modules
      ctx.fillStyle = "#000000"
      for (let r = 0; r < moduleCount; r++) {
        for (let c = 0; c < moduleCount; c++) {
          if (modules[r][c]) {
            ctx.fillRect(
              Math.round((c + margin) * scale),
              Math.round((r + margin) * scale),
              Math.ceil(scale),
              Math.ceil(scale)
            )
          }
        }
      }
    })
  }, [value, size])

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  )
}

export function CheckinModal({ participant, rawQrPayload, open, onClose }: CheckinModalProps) {
  const [hasAutoPrinted, setHasAutoPrinted] = useState(false)
  const modalRef = useRef<HTMLDivElement>(null)

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  useEffect(() => {
    if (open && participant && !hasAutoPrinted) {
      const timer = setTimeout(() => {
        handlePrint()
        setHasAutoPrinted(true)
      }, 800)
      return () => clearTimeout(timer)
    }
  }, [open, participant, hasAutoPrinted, handlePrint])

  useEffect(() => {
    if (!open) {
      setHasAutoPrinted(false)
    }
  }, [open])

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

  const rolePrintBg = participant.role === "TENANT" ? "#3B6FF5" : "#E2E8F0"
  const rolePrintColor = participant.role === "TENANT" ? "#FFFFFF" : "#1E293B"

  return (
    <>
      {/* ===== SCREEN MODAL (hidden on print) ===== */}
      <div
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 backdrop-blur-md animate-in fade-in duration-200"
        onClick={onClose}
        role="presentation"
      >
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

          {/* Badge card preview on screen */}
          <div className="rounded-2xl border border-border bg-card text-card-foreground shadow-2xl overflow-hidden">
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
              <h2 className="text-3xl font-extrabold text-card-foreground text-center text-balance leading-tight">
                {participant.full_name}
              </h2>

              <Badge
                className={cn(
                  "px-6 py-1.5 text-sm font-bold rounded-full",
                  roleBgClass
                )}
              >
                {participant.role}
              </Badge>

              {/* QR preview */}
              <div className="pt-2">
                <QrCodeCanvas value={rawQrPayload} size={140} />
              </div>

              {/* Extra details (screen only) */}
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
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-center gap-3 mt-5">
            <Button
              onClick={handlePrint}
              className="rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print Badge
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

      {/* ===== PRINT-ONLY BADGE (hidden on screen, visible on print) ===== */}
      <div className="print-badge-wrapper" style={{ display: "none" }}>
        <div className="print-badge">
          <div
            style={{
              width: "360px",
              borderRadius: "20px",
              overflow: "hidden",
              border: "2px solid #CBD5E1",
              background: "#FFFFFF",
              fontFamily: "Poppins, system-ui, sans-serif",
            }}
          >
            {/* Blue header */}
            <div
              style={{
                backgroundColor: "#3B6FF5",
                padding: "28px 24px 24px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: "32px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                  letterSpacing: "3px",
                  lineHeight: 1,
                }}
              >
                MEXPO
              </div>
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 600,
                  color: "rgba(255,255,255,0.8)",
                  letterSpacing: "3px",
                  textTransform: "uppercase",
                  marginTop: "8px",
                }}
              >
                Event Day Check-In Badge
              </div>
            </div>

            {/* Name + Role */}
            <div
              style={{
                padding: "32px 28px 24px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "16px",
              }}
            >
              <div
                style={{
                  fontSize: "32px",
                  fontWeight: 800,
                  textAlign: "center",
                  lineHeight: 1.15,
                  color: "#0F172A",
                  maxWidth: "100%",
                  wordBreak: "break-word",
                }}
              >
                {participant.full_name}
              </div>

              <div
                style={{
                  display: "inline-block",
                  padding: "6px 28px",
                  borderRadius: "999px",
                  fontSize: "14px",
                  fontWeight: 700,
                  backgroundColor: rolePrintBg,
                  color: rolePrintColor,
                  letterSpacing: "1.5px",
                  textTransform: "uppercase",
                }}
              >
                {participant.role}
              </div>
            </div>

            {/* Separator */}
            <div style={{ padding: "0 28px" }}>
              <div style={{ borderTop: "1.5px solid #E2E8F0" }} />
            </div>

            {/* QR Code */}
            <div
              style={{
                padding: "24px 28px 32px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <QrCodeCanvas value={rawQrPayload} size={200} />
              <div
                style={{
                  fontSize: "9px",
                  color: "#94A3B8",
                  letterSpacing: "2px",
                  textTransform: "uppercase",
                  fontWeight: 600,
                }}
              >
                Scan to verify
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
