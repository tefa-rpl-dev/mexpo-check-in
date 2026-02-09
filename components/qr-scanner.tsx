"use client"

import { useEffect, useRef, useCallback, useState } from "react"
import { Camera, CameraOff, RefreshCw } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { BarcodeDetector } from "barcode-detector"

interface QrScannerProps {
  onScan: (data: string) => void
  enabled: boolean
}

export function QrScanner({ onScan, enabled }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [selectedCamera, setSelectedCamera] = useState<string>("")
  const [cameraError, setCameraError] = useState<string>("")
  const [isCameraActive, setIsCameraActive] = useState(false)

  const stopCamera = useCallback(() => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current)
      scanIntervalRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    setIsCameraActive(false)
  }, [])

  const startCamera = useCallback(
    async (deviceId?: string) => {
      try {
        stopCamera()
        setCameraError("")

        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId }, facingMode: "environment" }
            : { facingMode: "environment" },
        }

        const stream = await navigator.mediaDevices.getUserMedia(constraints)
        streamRef.current = stream

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setIsCameraActive(true)
        }

        const devices = await navigator.mediaDevices.enumerateDevices()
        const videoDevices = devices.filter((d) => d.kind === "videoinput")
        setCameras(videoDevices)

        if (!selectedCamera && videoDevices.length > 0) {
          const activeTrack = stream.getVideoTracks()[0]
          const activeDeviceId = activeTrack.getSettings().deviceId
          setSelectedCamera(activeDeviceId || videoDevices[0].deviceId)
        }
      } catch (err) {
        if (err instanceof Error) {
          if (err.name === "NotAllowedError") {
            setCameraError("Camera permission denied. Please allow camera access to scan QR codes.")
          } else if (err.name === "NotFoundError") {
            setCameraError("No camera found. Please connect a camera device.")
          } else {
            setCameraError(`Camera error: ${err.message}`)
          }
        }
        setIsCameraActive(false)
      }
    },
    [stopCamera, selectedCamera]
  )

  useEffect(() => {
    if (enabled) {
      startCamera(selectedCamera || undefined)
    } else {
      stopCamera()
    }

    return () => {
      stopCamera()
    }
  }, [enabled, selectedCamera, startCamera, stopCamera])

  useEffect(() => {
    if (!isCameraActive || !enabled) return

    const scanQRCode = async () => {
      if (!videoRef.current || !canvasRef.current) return

      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")
      if (!ctx || video.readyState !== video.HAVE_ENOUGH_DATA) return

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)

      try {
        // @ts-expect-error - BarcodeDetector is a Web API not yet in all TS types
        if (typeof BarcodeDetector !== "undefined") {
          // @ts-expect-error - BarcodeDetector is a Web API not yet in all TS types
          const detector = new BarcodeDetector({ formats: ["qr_code"] })
          const barcodes = await detector.detect(imageData)
          if (barcodes.length > 0) {
            onScan(barcodes[0].rawValue)
            return
          }
        }
      } catch {
        // BarcodeDetector not available, silently skip
      }

      // Fallback: try using jsQR library
      try {
        const jsQR = (await import("jsqr")).default
        const code = jsQR(imageData.data, imageData.width, imageData.height)
        if (code) {
          onScan(code.data)
        }
      } catch {
        // jsQR not available either
      }
    }

    scanIntervalRef.current = setInterval(scanQRCode, 300)

    return () => {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current)
        scanIntervalRef.current = null
      }
    }
  }, [isCameraActive, enabled, onScan])

  const handleCameraChange = (deviceId: string) => {
    setSelectedCamera(deviceId)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Camera viewport */}
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border-2 border-primary/20 bg-foreground/5 shadow-lg">
        <div className="aspect-square relative">
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            playsInline
            muted
            autoPlay
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Scan overlay */}
          {isCameraActive && enabled && (
            <div className="absolute inset-0 pointer-events-none">
              {/* Corner markers */}
              <div className="absolute top-6 left-6 h-12 w-12 border-t-4 border-l-4 border-primary rounded-tl-lg" />
              <div className="absolute top-6 right-6 h-12 w-12 border-t-4 border-r-4 border-primary rounded-tr-lg" />
              <div className="absolute bottom-6 left-6 h-12 w-12 border-b-4 border-l-4 border-primary rounded-bl-lg" />
              <div className="absolute bottom-6 right-6 h-12 w-12 border-b-4 border-r-4 border-primary rounded-br-lg" />

              {/* Animated scan line */}
              <div className="absolute left-8 right-8 h-0.5 bg-primary/60 animate-scan-line shadow-[0_0_8px_hsl(var(--primary)/0.4)]" />
            </div>
          )}

          {/* Camera inactive overlay */}
          {!isCameraActive && !cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/80 gap-3">
              <Camera className="h-12 w-12 text-muted-foreground" />
              <p className="text-sm text-muted-foreground font-medium">Initializing camera...</p>
            </div>
          )}

          {/* Camera error overlay */}
          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/80 gap-3 px-6 text-center">
              <CameraOff className="h-12 w-12 text-destructive" />
              <p className="text-sm text-destructive font-medium">{cameraError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => startCamera(selectedCamera || undefined)}
                className="mt-2"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Retry
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Camera selector */}
      {cameras.length > 1 && (
        <div className="w-full max-w-md">
          <Select value={selectedCamera} onValueChange={handleCameraChange}>
            <SelectTrigger className="w-full bg-card text-card-foreground rounded-xl text-sm">
              <Camera className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue placeholder="Select camera" />
            </SelectTrigger>
            <SelectContent>
              {cameras.map((camera) => (
                <SelectItem key={camera.deviceId} value={camera.deviceId}>
                  {camera.label || `Camera ${cameras.indexOf(camera) + 1}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  )
}
