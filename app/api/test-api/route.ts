import { NextResponse } from "next/server";


/**
 * GET /api/test-api
 * 
 * Mock telemetry target endpoint. Designed to simulate random system instability (50% failure rate)
 * and changing system metrics (CPU load, connections, uptime). This facilitates real-time 
 * visualization testing on the dashboard (e.g. testing outage transitions, recovery alerts, and charts).
 * 
 * @returns NextResponse with status 200 (success) or 500 (simulated failure).
 */
export async function GET() {
  // Simulate a 50% chance of system instability/outage
  const isFailure = Math.random() > 0.5;

  if (isFailure) {
    return NextResponse.json(
      {
        status: "error",
        message: "Simulated system instability detected in cluster node",
        code: "ERR_UNSTABLE_NODE",
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }

  // Return a healthy status with mock resource telemetry
  return NextResponse.json({
    status: "success",
    data: {
      uptime: 99.99,
      load: parseFloat(Math.random().toFixed(2)),
      active_connections: Math.floor(Math.random() * 1000)
    },
    timestamp: new Date().toISOString()
  });
}
