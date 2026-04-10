import type { ConversationHistoryItem } from "../types/chat";

type Props = {
  conversations: ConversationHistoryItem[];
  selectedId: number | null;
  onSelect: (conversationId: number | null) => void;
  onRefreshHistory: () => void;
  onNewConversation: () => void;
  loading: boolean;
};

export function ChatSidebar({
  conversations,
  selectedId,
  onSelect,
  onRefreshHistory,
  onNewConversation,
  loading,
}: Props) {
  return (
    <aside className="w-80 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onNewConversation}
          className="flex-1 rounded-md border border-cyan-400/50 px-3 py-2 text-sm font-medium text-cyan-200 transition hover:border-cyan-300 hover:text-cyan-100"
        >
          + New Chat
        </button>
        <button
          type="button"
          onClick={onRefreshHistory}
          className="rounded-md border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
        >
          {loading ? "..." : "Refresh"}
        </button>
      </div>
      <div className="space-y-2 overflow-y-auto pr-1">
        {conversations.map((conversation) => {
          const active = conversation.id === selectedId;
          return (
            <button
              key={conversation.id}
              type="button"
              onClick={() => onSelect(conversation.id)}
              className={`w-full rounded-md border px-3 py-2 text-left text-sm transition ${
                active
                  ? "border-cyan-400 bg-cyan-400/10 text-cyan-100"
                  : "border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              <p className="line-clamp-1 font-medium">{conversation.title}</p>
              <p className="mt-1 text-xs text-slate-500">
                {new Date(conversation.created_at).toLocaleString()}
              </p>
            </button>
          );
        })}
        {conversations.length === 0 ? (
          <p className="rounded-md border border-slate-800 bg-slate-900/80 px-3 py-4 text-xs text-slate-500">
            No conversations yet. Start a new chat.
          </p>
        ) : null}
      </div>
    </aside>
  );
}
