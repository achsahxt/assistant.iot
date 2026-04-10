import type { MessageItem } from "../types/chat";

type Props = {
  messages: MessageItem[];
  isStreaming: boolean;
  suggestions: string[];
  onApplySuggestion: (text: string) => void;
};

export function ChatWindow({ messages, isStreaming, suggestions, onApplySuggestion }: Props) {
  return (
    <section className="flex h-full flex-1 flex-col">
      <div className="border-b border-slate-800 bg-slate-900 p-4">
        <h2 className="text-sm font-semibold text-slate-200">Conversation</h2>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900 p-6 text-sm text-slate-400">
            Ask anything. You can debug code, summarize text, and generate structured output.
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-3xl rounded-2xl p-3 text-sm shadow-sm ${
                message.role === "user"
                  ? "ml-auto bg-indigo-600 text-white"
                  : "border border-slate-800 bg-slate-900 text-slate-100"
              }`}
            >
              <p className="whitespace-pre-wrap leading-6">{message.content}</p>
            </div>
          ))
        )}
        {isStreaming ? <p className="text-xs text-slate-500">Assistant is typing...</p> : null}
        {suggestions.length > 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
            <p className="mb-2 text-xs text-slate-400">Prompt suggestions</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onApplySuggestion(item)}
                  className="rounded-md border border-indigo-500/40 px-2 py-1 text-xs text-indigo-200 hover:bg-indigo-500/10"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
