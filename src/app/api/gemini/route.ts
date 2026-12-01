type ChatMessage = { role: "user" | "assistant"; text: string };

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
};

type GeminiErrorResponse = {
  error?: {
    message?: string;
  };
};

export async function GET() {
  return Response.json({ configured: Boolean(process.env.GEMINI_API_KEY) });
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Gemini is not configured. Add GEMINI_API_KEY to the project root .env.local file and restart the app." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || !("messages" in body) || !Array.isArray(body.messages)) {
    return Response.json({ error: "Provide a messages array." }, { status: 400 });
  }

  const messages: ChatMessage[] = [];
  for (const message of body.messages.slice(-20)) {
    if (
      typeof message !== "object" ||
      message === null ||
      !("role" in message) ||
      !("text" in message) ||
      (message.role !== "user" && message.role !== "assistant") ||
      typeof message.text !== "string" ||
      message.text.trim().length === 0 ||
      message.text.length > 4000
    ) {
      return Response.json({ error: "Each message must have a user or assistant role and contain 1–4000 characters." }, { status: 400 });
    }
    messages.push(message);
  }

  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return Response.json({ error: "Add a user message before sending." }, { status: 400 });
  }

  const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent";
  const payload = {
    systemInstruction: {
      parts: [{
        text: "You are Phoenix Assistant. Help users understand and maintain software repositories. The current Phoenix interface contains sample repository information and is not connected to a live repository. Do not claim to have inspected source code or repository evidence unless it was provided in the conversation.",
      }],
    },
    contents: messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.text }],
    })),
  };

  let upstream: Response | undefined;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      upstream = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30_000),
        cache: "no-store",
      });
    } catch {
      if (attempt === 1) {
        return Response.json({ error: "Could not reach Gemini. Check your connection and try again." }, { status: 502 });
      }
      continue;
    }

    if (![500, 502, 503, 504].includes(upstream.status) || attempt === 1) break;
    await new Promise((resolve) => setTimeout(resolve, 800));
  }

  if (!upstream) {
    return Response.json({ error: "Could not reach Gemini. Check your connection and try again." }, { status: 502 });
  }

  if (!upstream.ok) {
    let providerMessage: string | undefined;
    try {
      const providerError = await upstream.json() as GeminiErrorResponse;
      providerMessage = providerError.error?.message;
    } catch {
      providerMessage = undefined;
    }

    if (upstream.status === 429) {
      return Response.json({ error: "Gemini quota or rate limit reached. Check your Google AI Studio limits and try again later." }, { status: 429 });
    }
    if (upstream.status === 401 || upstream.status === 403) {
      return Response.json({ error: "Gemini rejected the API key. Check that the key is valid and enabled for the Gemini API." }, { status: 502 });
    }
    if (upstream.status === 404) {
      return Response.json({ error: "The configured Gemini model is unavailable for this API key or API version." }, { status: 502 });
    }
    if ([500, 502, 503, 504].includes(upstream.status)) {
      return Response.json({ error: "Gemini is temporarily unavailable after a retry. Wait a moment and try again." }, { status: 503 });
    }
    return Response.json({
      error: `Gemini returned HTTP ${upstream.status}.${providerMessage ? ` ${providerMessage}` : ""}`,
    }, { status: 502 });
  }

  let result: GeminiResponse;
  try {
    result = await upstream.json() as GeminiResponse;
  } catch {
    return Response.json({ error: "Gemini returned an unreadable response." }, { status: 502 });
  }

  const text = result.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    return Response.json({ error: "Gemini returned no text. Please try a different question." }, { status: 502 });
  }

  return Response.json({ text });
}
