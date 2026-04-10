import { useMemo, useState } from "react";

import { AuthForm } from "./components/AuthForm";
import { ChatSidebar } from "./components/ChatSidebar";
import { ChatWindow } from "./components/ChatWindow";
import { MessageInput } from "./components/MessageInput";
import { UploadPanel } from "./components/UploadPanel";
import { useAuth } from "./hooks/useAuth";
import { useChat } from "./hooks/useChat";
import type { RoleContext } from "./types/chat";

function App() {
  const { accessToken, user, login, signup, logout } = useAuth();
  const {
    conversations,
    activeConversationId,
    activeConversation,
    messages,
    suggestions,
    loadingHistory,
    streaming,
    loadHistory,
    selectConversation,
    createConversation,
    streamMessage,
    uploadFile,
  } = useChat(accessToken);

  const [role, setRole] = useState<RoleContext>("general");
  const [uploadedSummary, setUploadedSummary] = useState<string>("");

  const conversationTitle = useMemo(() => {
    if (!activeConversation) return "New conversation";
    return activeConversation.title || "Conversation";
  }, [activeConversation]);

  if (!accessToken || !user) {
    return (
      <div className="min-h-screen bg-slate-950 p-4">
        <AuthForm onLogin={login} onSignup={signup} />
      </div>
    );
  }

  return (
    <div className="h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex h-full max-w-7xl gap-4 p-4">
        <ChatSidebar
          conversations={conversations}
          selectedId={activeConversationId}
          onSelect={(conversationId: number | null) => selectConversation(conversationId)}
          onRefreshHistory={loadHistory}
          onNewConversation={createConversation}
          loading={loadingHistory}
        />

        <main className="flex min-w-0 flex-1 flex-col rounded-2xl border border-slate-800 bg-slate-900">
          <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Assistant.ai</p>
              <h1 className="text-sm font-semibold text-white">{conversationTitle}</h1>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as RoleContext)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="general">General</option>
                <option value="student">Student</option>
                <option value="developer">Developer</option>
              </select>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
              >
                Logout
              </button>
            </div>
          </header>

          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-4">
            <section className="lg:col-span-3">
              <ChatWindow
                messages={messages}
                suggestions={suggestions}
                isStreaming={streaming}
                onApplySuggestion={(text) => {
                  void (async () => {
                    await streamMessage(text, role);
                  })();
                }}
              />
            </section>
            <aside className="lg:col-span-1">
              <UploadPanel
                roleContext={role}
                loading={streaming}
                onUpload={async (file, roleContext) => {
                  const summary = await uploadFile(file, roleContext);
                  setUploadedSummary(summary);
                }}
              />
              {uploadedSummary ? (
                <div className="mt-3 rounded-md border border-slate-700 bg-slate-950 p-3 text-xs text-slate-300">
                  Last upload summarized.
                </div>
              ) : null}
            </aside>
          </div>

          <footer className="border-t border-slate-800 p-4">
            <MessageInput
              onSend={async (message) => {
                await streamMessage(message, role);
              }}
              disabled={streaming}
            />
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
