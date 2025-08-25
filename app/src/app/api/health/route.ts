import { NextResponse } from "next/server"

export async function GET() {
  return NextResponse.json({ 
    status: "healthy",
    shadcnUI: "initialized",
    timestamp: new Date().toISOString()
  })
}