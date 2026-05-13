import { NextResponse } from "next/server";

export async function GET() {
  // 50% chance of failure
  const isFailure = Math.random() > 0.5;

  if (isFailure) {
    return NextResponse.json(
      { 
        status: "error", 
        message: "Simulated system instability detected",
        code: "ERR_UNSTABLE_NODE",
        timestamp: new Date().toISOString()
      }, 
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "success",
    data: {
      uptime: 99.99,
      load: Math.random().toFixed(2),
      active_connections: Math.floor(Math.random() * 1000)
    },
    timestamp: new Date().toISOString()
  });
}
