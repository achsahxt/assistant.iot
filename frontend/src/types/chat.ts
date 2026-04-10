export type RoleContext = "general" | "student" | "developer";

export interface UserPublic {
  id: number;
  email: string;
  role: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserPublic;
}

export interface ChatRequest {
  message: string;
  conversation_id?: number;
  role_context: RoleContext;
}

export interface ChatResponse {
  conversation_id: number;
  response: string;
  suggestions: string[];
}

export interface MessageItem {
  id: number;
  role: string;
  content: string;
  created_at: string;
}

export interface ConversationHistoryItem {
  id: number;
  title: string;
  created_at: string;
  messages: MessageItem[];
}

export interface UploadSummaryResponse {
  filename: string;
  summary: string;
  suggestions: string[];
}

export interface StructuredOutputRequest {
  prompt: string;
  output_schema: Record<string, unknown>;
  role_context: RoleContext;
}

export interface StructuredOutputResponse {
  result: Record<string, unknown>;
  role_context: RoleContext;
}
