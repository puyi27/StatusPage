import { NextResponse } from 'next/server';

/**
 * Static word pool used to dynamically interpolate the {{random_word}} query token,
 * which helps simulate dynamic testing conditions or query variety during debug cycles.
 */
const randomWords = [
  "sevilla", "madrid", "tecnologia", "inteligencia artificial", 
  "nextjs", "react", "programacion", "ciberseguridad", 
  "novedades espaciales", "coches electricos"
];

interface PingProxyPayload {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  payload?: any;
}

/**
 * POST /api/ping
 * 
 * Interactive request proxy endpoint. Serves as a diagnostic tool that executes 
 * HTTP requests from the server-side to bypass CORS issues, supporting custom HTTP methods, 
 * payload injection, and automatic {{random_word}} template token substitution.
 * 
 * @param req HTTP request containing target URL, headers, method, and payload
 * @returns NextResponse detailing the remote status, latency, and returned payload preview
 */
export async function POST(req: Request) {
  try {
    const body: PingProxyPayload | null = await req.json().catch(() => null);
    
    if (!body || !body.url) {
      return NextResponse.json(
        { isUp: false, errorMessage: "Target 'url' property is required in the JSON body" },
        { status: 400 }
      );
    }

    let finalUrl = body.url;

    // Perform templated random word token interpolation
    if (finalUrl.includes('{{random_word}}')) {
      const randomIndex = Math.floor(Math.random() * randomWords.length);
      finalUrl = finalUrl.replace('{{random_word}}', randomWords[randomIndex]);
    }

    const { headers: customHeaders, method = 'GET', payload } = body; 
    const start = performance.now();

    try {
      const fetchOptions: RequestInit = {
        method: method.toUpperCase(),
        cache: 'no-store',
        headers: {
          'User-Agent': 'FAE Telemetry Probe/1.0',
          'Accept': 'application/json',
          ...(customHeaders || {}) 
        },
        next: { revalidate: 0 }
      };

      // Set body if we are using an HTTP verb that supports request payloads
      if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) && payload) {
        fetchOptions.body = typeof payload === 'string' ? payload : JSON.stringify(payload);
        if (!fetchOptions.headers) fetchOptions.headers = {};
        (fetchOptions.headers as any)['Content-Type'] = 'application/json';
      }

      // Execute request with a default 10s abort limit
      const response = await fetch(finalUrl, {
        ...fetchOptions,
        signal: AbortSignal.timeout(10000)
      });

      const latency_ms = Math.floor(performance.now() - start);
      let responseData: any = null;

      const text = await response.text();
      try {
        responseData = JSON.parse(text);
      } catch {
        // Fallback for non-JSON responses
        responseData = { 
          message: "Response content is not standard JSON", 
          preview: text.length > 200 ? `${text.slice(0, 200)}...` : text 
        };
      }

      return NextResponse.json({
        isUp: response.ok,
        statusCode: response.status,
        latency_ms,
        data: responseData
      });

    } catch (fetchError: any) {
      // Handles target network timeouts, unresolved hosts, or socket resets
      return NextResponse.json({
        isUp: false,
        statusCode: 503,
        errorMessage: fetchError.name === "TimeoutError" ? "Connection Timed Out" : fetchError.message,
        latency_ms: Math.floor(performance.now() - start)
      });
    }

  } catch (globalError: any) {
    console.error("[API] POST /api/ping critical proxy failure:", globalError);
    return NextResponse.json({
      isUp: false,
      statusCode: 500,
      errorMessage: "Critical internal telemetry proxy error",
      details: globalError.message
    }, { status: 500 });
  }
}