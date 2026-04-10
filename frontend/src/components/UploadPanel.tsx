import { useState } from "react";
import type { RoleContext } from "../types/chat";

type Props = {
  roleContext: RoleContext;
  onUpload: (file: File, role: RoleContext) => Promise<void>;
  loading: boolean;
};

export function UploadPanel({ roleContext, onUpload, loading }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");

  async function submit() {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    setError("");
    try {
      await onUpload(file, roleContext);
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <h3 className="text-sm font-semibold text-slate-100">File summary</h3>
      <input
        className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-md file:border file:border-slate-700 file:bg-slate-800 file:px-3 file:py-2 file:text-slate-100"
        type="file"
        accept=".txt,.md,.pdf"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <button
        className="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
        type="button"
        disabled={loading}
        onClick={submit}
      >
        {loading ? "Summarizing..." : "Upload and summarize"}
      </button>
      {error && <p className="text-xs text-rose-400">{error}</p>}
      <p className="text-xs text-slate-400">Supported formats: .txt, .md, .pdf</p>
    </section>
  );
}
