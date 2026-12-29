import { Send, Square } from "lucide-react";
import { HTTP_METHODS } from "@api-playground/core";
import type { HttpMethod } from "@api-playground/core";

const METHOD_BADGE_STYLE: Record<HttpMethod, string> = {
  GET: "text-emerald-700 dark:text-emerald-400",
  POST: "text-amber-700 dark:text-amber-400",
  PUT: "text-blue-700 dark:text-blue-400",
  PATCH: "text-violet-700 dark:text-violet-400",
  DELETE: "text-rose-700 dark:text-rose-400",
  HEAD: "text-cyan-700 dark:text-cyan-400",
  OPTIONS: "text-slate-600 dark:text-slate-300",
};

interface RequestBarProps {
  method: HttpMethod;
  url: string;
  onMethodChange: (method: HttpMethod) => void;
  onUrlChange: (url: string) => void;
  onSend: () => void;
  onCancel?: () => void;
  isSending?: boolean;
}

export function RequestBar({
  method,
  url,
  onMethodChange,
  onUrlChange,
  onSend,
  onCancel,
  isSending = false,
}: RequestBarProps) {
  const canSend = url.trim().length > 0 && !isSending;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSend();
      }}
      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
    >
      <div className="flex items-center flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus-within:ring-2 focus-within:ring-emerald-500 overflow-hidden">
        <select
          aria-label="HTTP method"
          value={method}
          onChange={(e) => onMethodChange(e.target.value as HttpMethod)}
          className={`h-10 pl-3 pr-2 bg-transparent font-mono text-xs font-bold outline-none border-r border-slate-200 dark:border-slate-800 cursor-pointer ${METHOD_BADGE_STYLE[method]}`}
        >
          {HTTP_METHODS.map((m) => (
            <option
              key={m}
              value={m}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {m}
            </option>
          ))}
        </select>

        <input
          type="text"
          aria-label="Request URL"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder="https://api.example.com/v1/orders?page=1"
          spellCheck={false}
          className="h-10 flex-1 px-3 bg-transparent font-mono text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none"
        />
      </div>

      {isSending && onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          <span>Cancel</span>
        </button>
      ) : (
        <button
          type="submit"
          disabled={!canSend}
          className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      )}
    </form>
  );
}
