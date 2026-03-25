import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { url, headers: customHeaders } = await req.json();
    const start = performance.now();
    
    const response = await fetch(url, { 
      method: 'GET', 
      cache: 'no-store',
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
        ...customHeaders // Aquí inyectamos las llaves que necesites
      }
    });
    
    const latency_ms = Math.floor(performance.now() - start);
    const text = await response.text();
    let data = null;

    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text.slice(0, 200) };
    }

    return NextResponse.json({
      isUp: response.ok,
      statusCode: response.status,
      latency_ms,
      data
    });

  } catch (error: any) {
    return NextResponse.json({
      isUp: false,
      statusCode: 500,
      errorMessage: error.message
    });
  }
}