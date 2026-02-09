"use client"

import { useState, useCallback, useRef } from "react"
import { CheckinHeader } from "@/components/checkin-header"
import { QrScanner } from "@/components/qr-scanner"
import { StatusFeedback } from "@/components/status-feedback"
import { BadgeCard, type ParticipantData } from "@/components/badge-card"
import { Button } from "@/components/ui/button"
import { Printer, RotateCcw } from "lucide-react"

type AppStatus = "ready" | "scanning" | "validating" | "success" | "error" | "printing"

const SCAN_COOLDOWN_MS = 3000

export default function CheckInPage() {
  const [appStatus, setAppStatus] = useState<AppStatus>("scanning")
  const [feedbackStatus, setFeedbackStatus] = useState<"ready" | "validating" | "success" | "error">("ready")
  const [feedbackMessage, setFeedbackMessage] = useState("")
  const [participant, setParticipant] = useState<ParticipantData | null>(null)
  const lastScanRef = useRef<string>("")
  const cooldownRef = useRef<boolean>(false)

  const resetToScanning = useCallback(() => {
    setAppStatus("scanning")
    setFeedbackStatus("ready")
    setFeedbackMessage("")
    setParticipant(null)
    lastScanRef.current = ""
    cooldownRef.current = false
  }, [])

  const handlePrint = useCallback(() => {
    setAppStatus("printing")
    // Short delay to allow UI to update before print dialog
    setTimeout(() => {
      window.print()
      // After print dialog closes, reset
      setTimeout(() => {
        resetToScanning()
      }, 500)
    }, 200)
  }, [resetToScanning])

  const handleScan = useCallback(
    async (rawData: string) => {
      // Prevent duplicate scans during cooldown
      if (cooldownRef.current) return
      if (rawData === lastScanRef.current) return

      lastScanRef.current = rawData
      cooldownRef.current = true

      // Reset cooldown after delay
      setTimeout(() => {
        cooldownRef.current = false
      }, SCAN_COOLDOWN_MS)

      // Parse QR data
      let userUuid: string
      try {
        const parsed = JSON.parse(rawData)
        userUuid = parsed.user_uuid
        if (!userUuid) throw new Error("Missing user_uuid")
      } catch {
        setAppStatus("error")
        setFeedbackStatus("error")
        setFeedbackMessage("Invalid QR code format. Expected JSON with user_uuid.")
        return
      }

      // Validate with API
      setAppStatus("validating")
      setFeedbackStatus("validating")
      setFeedbackMessage("Validating participant...")

      try {
        const response = await fetch("/api/check-in", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_uuid: userUuid }),
        })

        const data = await response.json()

        if (!response.ok || !data.success) {
          setAppStatus("error")
          setFeedbackStatus("error")
          setFeedbackMessage(data.error || "Check-in failed. Please try again.")
          return
        }

        // Success
        const participantData: ParticipantData = {
          uuid: data.user.uuid,
          full_name: data.user.full_name,
          email: data.user.email,
          status: data.user.status,
          role: data.user.role,
          checked_in_at: data.checked_in_at,
        }

        setParticipant(participantData)
        setAppStatus("success")
        setFeedbackStatus("success")
        setFeedbackMessage(`${participantData.full_name} — Check-in confirmed!`)
      } catch {
        setAppStatus("error")
        setFeedbackStatus("error")
        setFeedbackMessage("Network error. Please check your connection and try again.")
      }
    },
    []
  )

  const scannerEnabled = appStatus === "scanning" || appStatus === "ready"

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <CheckinHeader status={appStatus} />

      <main className="flex-1 flex flex-col items-center px-4 pb-8">
        {/* Hero section - like the blue card in main MEXPO site */}
        <section className="no-print w-full max-w-2xl mt-4 rounded-3xl bg-primary px-6 py-10 text-center relative overflow-hidden">
          {/* Decorative shapes */}
          <div className="absolute top-0 left-0 w-32 h-32 bg-primary-foreground/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute top-1/2 right-0 w-24 h-24 bg-primary-foreground/5 rounded-full translate-x-1/2" />
          <div className="absolute bottom-0 left-1/4 w-16 h-16 bg-primary-foreground/5 rounded-full translate-y-1/2" />

          <p className="text-primary-foreground/80 text-sm font-medium mb-2 relative z-10">
            {'Manage your event exhibition or expo easily with '}
            <strong className="text-primary-foreground">MEXPO</strong>
            {'!'}
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-primary-foreground tracking-tight text-balance relative z-10">
            EVENT CHECK-IN
          </h1>
          <p className="text-primary-foreground/70 text-sm mt-3 max-w-md mx-auto relative z-10">
            Scan participant QR code to confirm attendance
          </p>
        </section>

        {/* Scanner area */}
        <section className="no-print w-full max-w-2xl mt-8 flex flex-col items-center gap-6">
          <QrScanner onScan={handleScan} enabled={scannerEnabled} />

          {/* Status feedback */}
          <div className="w-full max-w-md">
            <StatusFeedback status={feedbackStatus} message={feedbackMessage} />
          </div>
        </section>

        {/* Success view with badge and actions */}
        {participant && (appStatus === "success" || appStatus === "printing") && (
          <section className="w-full max-w-2xl mt-8 flex flex-col items-center gap-6">
            <BadgeCard participant={participant} />

            <div className="no-print flex items-center gap-3">
              <Button
                onClick={handlePrint}
                className="rounded-xl px-6 py-3 text-sm font-semibold"
              >
                <Printer className="mr-2 h-4 w-4" />
                Print Badge
              </Button>
              <Button
                variant="outline"
                onClick={resetToScanning}
                className="rounded-xl px-6 py-3 text-sm font-semibold bg-transparent"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Scan Next
              </Button>
            </div>
          </section>
        )}

        {/* Error actions */}
        {appStatus === "error" && (
          <div className="no-print mt-6">
            <Button
              variant="outline"
              onClick={resetToScanning}
              className="rounded-xl px-6 py-3 text-sm font-semibold bg-transparent"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="no-print py-4 text-center text-xs text-muted-foreground">
        MEXPO Check-In System
      </footer>
    </div>
  )
}
