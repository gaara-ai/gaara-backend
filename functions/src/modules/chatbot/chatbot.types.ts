export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: FirebaseFirestore.Timestamp;
}

export interface ChatSession {
  id: string;
  userId: string;
  title?: string;
  messages: ChatMessage[];
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
  isActive: boolean;
}

export interface SendMessagePayload {
  sessionId?: string; // if omitted, creates a new session
  message: string;
}

export interface SendMessageResult {
  sessionId: string;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
}