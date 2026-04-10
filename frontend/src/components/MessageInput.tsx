import { useState } from "react";

type MessageInputProps = {
  onSend: (message: string) => Promise<void>;
  disabled?: boolean;
};

export function MessageInput({ onSend, disabled }: MessageInputProps) {
  const [text, setText] = useState("");

  async function submit() {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    setText("");
    await onSend(trimmed);
  }

  return (
    <div className="border-t border-slate-800 bg-slate-950 p-4">
      <div className="mx-auto flex max-w-4xl items-center gap-3">
        <textarea
          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none ring-cyan-500/0 transition focus:ring-2"
          placeholder="Ask Assistant.ai anything..."
          value={text}
          disabled={disabled}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={async (event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              await submit();
            }
          }}
          rows={1}
        />
        <button
          type="button"
          disabled={disabled || !text.trim()}
          onClick={submit}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </div>
  );
}
