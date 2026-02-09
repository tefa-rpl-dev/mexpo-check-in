import React from "react"
import type { Metadata, Viewport } from 'next'
import { Poppins } from 'next/font/google'

import './globals.css'

const _poppins = Poppins({ 
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-poppins',
})

export const metadata: Metadata = {
  title: 'MEXPO Check-In',
  description: 'Event day check-in system for MEXPO - Scan QR codes to confirm participant attendance',
}

export const viewport: Viewport = {
  themeColor: '#3B82F6',
  width: 'device-width',
  initialScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" style={{ "--font-poppins": "Poppins" } as React.CSSProperties}>
      <body className="font-sans antialiased min-h-screen" style={{ fontFamily: "var(--font-poppins), Poppins, system-ui, sans-serif" }}>{children}</body>
    </html>
  )
}
