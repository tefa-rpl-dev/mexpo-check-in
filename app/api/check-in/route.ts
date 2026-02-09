import { NextRequest, NextResponse } from "next/server"

const API_BASE = "https://mexpo-api.smktelkom-mlg.sch.id"
const EVENT_ID = "8cbaa37a-3049-4d28-9a7b-d2f9da2459c8"
const AUTH_USERNAME = "bidinCaem"
const AUTH_PASSWORD = "bidinGuruSMK"

interface EventUser {
  uuid: string
  full_name: string
  email: string
  status: string
  role: string
}

interface ApiResponse {
  success: boolean
  message: string
  data: EventUser[]
  meta: {
    counts: number
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_uuid } = body

    if (!user_uuid || typeof user_uuid !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid QR code data: missing user_uuid" },
        { status: 400 }
      )
    }

    const credentials = Buffer.from(`${AUTH_USERNAME}:${AUTH_PASSWORD}`).toString("base64")

    const apiResponse = await fetch(
      `${API_BASE}/public-api/users/event/${EVENT_ID}`,
      {
        method: "GET",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    )

    if (!apiResponse.ok) {
      return NextResponse.json(
        { success: false, error: `API error: ${apiResponse.status} ${apiResponse.statusText}` },
        { status: 502 }
      )
    }

    const apiData: ApiResponse = await apiResponse.json()

    if (!apiData.success || !apiData.data) {
      return NextResponse.json(
        { success: false, error: "Failed to retrieve event data" },
        { status: 502 }
      )
    }

    const user = apiData.data.find((u: EventUser) => u.uuid === user_uuid)

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Participant not found in event registration" },
        { status: 404 }
      )
    }

    if (user.status !== "APPROVED") {
      return NextResponse.json(
        {
          success: false,
          error: `Participant status is "${user.status}" — only APPROVED participants can check in`,
          user: {
            full_name: user.full_name,
            status: user.status,
            role: user.role,
          },
        },
        { status: 403 }
      )
    }

    return NextResponse.json({
      success: true,
      user: {
        uuid: user.uuid,
        full_name: user.full_name,
        email: user.email,
        status: user.status,
        role: user.role,
      },
      checked_in_at: new Date().toISOString(),
    })
  } catch {
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
