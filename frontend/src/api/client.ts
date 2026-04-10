import type {
  AuthResponse,
  ChatRequest,
  ChatResponse,
  ConversationHistoryItem,
  UploadSummaryResponse,
} from "../types/chat";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

type RequestOptions = {
  method?: "GET" | "POST";
  token?: string;
  body?: unknown;
  formData?: FormData;
};

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (!options.formData) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.formData ?? (options.body ? JSON.stringify(options.body) : undefined),
  });

  if (!response.ok) {
    let detail = "Request failed";
    try {
      const data = await response.json();
      detail = data.detail ?? detail;
    } catch {
      // Keep fallback detail.
    }
    throw new Error(detail);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
}

export async function signup(email: string, password: string, role: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/signup", {
    method: "POST",
    body: { email, password, role },
  });
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export async function getHistory(token: string): Promise<ConversationHistoryItem[]> {
  return apiRequest<ConversationHistoryItem[]>("/history", { token });
}

export async function sendChat(token: string, payload: ChatRequest): Promise<ChatResponse> {
  return apiRequest<ChatResponse>("/chat", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function getSuggestions(token: string, payload: ChatRequest): Promise<string[]> {
  const response = await apiRequest<{ suggestions: string[] }>("/chat/suggestions", {
    method: "POST",
    token,
    body: payload,
  });
  return response.suggestions;
}

export async function uploadAndSummarize(
  token: string,
  file: File,
  roleContext: string,
): Promise<UploadSummaryResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const query = new URLSearchParams({ role_context: roleContext }).toString();
  return apiRequest<UploadSummaryResponse>(`/upload?${query}`, {
    method: "POST",
    token,
    formData,
  });
}

type StreamResult = {
  text: string;
  conversationId: number | null;
};

export async function streamChat(
  token: string,
  payload: ChatRequest,
  onDelta: (delta: string) => void,
): Promise<StreamResult> {
  const response = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !response.body) {
    throw new Error("Streaming request failed");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";
  let conversationId: number | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundaryIndex = buffer.indexOf("\n\n");
    while (boundaryIndex !== -1) {
      const eventBlock = buffer.slice(0, boundaryIndex);
      buffer = buffer.slice(boundaryIndex + 2);

      const dataLine = eventBlock
        .split("\n")
        .find((line) => line.startsWith("data:"))
        ?.replace(/^data:\s*/, "");

      if (dataLine) {
        if (dataLine === "[DONE]") {
          return { text: fullText, conversationId };
        }
        try {
          const parsed = JSON.parse(dataLine) as { delta?: string; conversation_id?: number };
          if (typeof parsed.conversation_id === "number") {
            conversationId = parsed.conversation_id;
          }
          if (parsed.delta) {
            fullText += parsed.delta;
            onDelta(parsed.delta);
          }
        } catch {
          // Ignore malformed chunks.
        }
      }
      boundaryIndex = buffer.indexOf("\n\n");
    }
  }

  return { text: fullText, conversationId };
}
