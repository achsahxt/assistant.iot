import { useMemo, useState } from "react";

import { getHistory, streamChat, uploadAndSummarize } from "../api/client";
import type { ConversationHistoryItem, MessageItem, RoleContext } from "../types/chat";

export function useChat(token: string | null) {
  const [conversations, setConversations] = useState<ConversationHistoryItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const messages: MessageItem[] = useMemo(() => {
    const persisted = activeConversation?.messages ?? [];
    if (!streamingText) return persisted;
    return [
      ...persisted,
      {
        id: -1,
        role: "assistant",
        content: streamingText,
        created_at: new Date().toISOString(),
      },
    ];
  }, [activeConversation, streamingText]);

  async function loadHistory() {
    if (!token) return;
    setLoadingHistory(true);
    try {
      const items = await getHistory(token);
      setConversations(items);
      if (items.length > 0 && !activeConversationId) {
        setActiveConversationId(items[0].id);
      }
    } finally {
      setLoadingHistory(false);
    }
  }

  function selectConversation(conversationId: number | null) {
    setActiveConversationId(conversationId);
    setStreamingText("");
    setSuggestions([]);
  }

  async function sendMessage(input: string, roleContext: RoleContext) {
    if (!token || !input.trim()) return;
    setLoading(true);
    setSuggestions([]);
    setStreamingText("");

    try {
      const streamResult = await streamChat(
        token,
        {
          message: input,
          conversation_id: activeConversationId ?? undefined,
          role_context: roleContext,
        },
        (delta) => setStreamingText((prev) => `${prev}${delta}`),
      );

      await loadHistory();
      if (streamResult.conversationId) {
        setActiveConversationId(streamResult.conversationId);
      }
      setStreamingText("");
    } finally {
      setLoading(false);
    }
  }

  async function uploadFile(file: File, roleContext: RoleContext): Promise<string> {
    if (!token) return "";
    setLoading(true);
    try {
      const result = await uploadAndSummarize(token, file, roleContext);
      setSuggestions(result.suggestions);
      return result.summary;
    } finally {
      setLoading(false);
    }
  }

  return {
    conversations,
    activeConversationId,
    activeConversation,
    messages,
    loading,
    loadingHistory,
    suggestions,
    loadHistory,
    selectConversation,
    sendMessage,
    uploadFile,
    createConversation: () => selectConversation(null),
    streamMessage: async (input: string, roleContext: RoleContext, conversationId?: number | null) => {
      if (conversationId !== undefined) {
        setActiveConversationId(conversationId);
      }
      await sendMessage(input, roleContext);
    },
    setActiveConversationId: (conversationId: number | null) => selectConversation(conversationId),
    streaming: loading,
  };
}
