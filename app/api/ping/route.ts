import { NextResponse } from 'next/server';

const randomWords = [
  "sevilla", "madrid", "tecnologia", "inteligencia artificial", 
  "nextjs", "react", "programacion", "ciberseguridad", 
  "novedades espaciales", "coches electricos"
];

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    
    if (!body || !body.url) {
      return NextResponse.json({ isUp: false, errorMessage: "Missing URL" });
    }

    let finalUrl = body.url;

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
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          ...(customHeaders || {}) 
        },
        next: { revalidate: 0 }
      };

      if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) && payload) {
        fetchOptions.body = typeof payload === 'string' ? payload : JSON.stringify(payload);
        if (!fetchOptions.headers) fetchOptions.headers = {};
        (fetchOptions.headers as any)['Content-Type'] = 'application/json';
      }

      const response = await fetch(finalUrl, fetchOptions);

      const latency_ms = Math.floor(performance.now() - start);
      let data = null;

      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: "Response is not JSON", preview: text.slice(0, 100) };
      }

      return NextResponse.json({
        isUp: response.ok,
        statusCode: response.status,
        latency_ms,
        data
      });

    } catch (fetchError: any) {
      return NextResponse.json({
        isUp: false,
        statusCode: 503,
        errorMessage: fetchError.message,
        latency_ms: Math.floor(performance.now() - start)
      });
    }

  } catch (globalError: any) {
    return NextResponse.json({
      isUp: false,
      statusCode: 500,
      errorMessage: "Critical Proxy Error"
    });
  }
}