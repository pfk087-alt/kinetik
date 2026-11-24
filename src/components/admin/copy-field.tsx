"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <input readOnly value={value} className="input truncate font-mono text-[10px]" onFocus={(event) => event.currentTarget.select()} />
      <button type="button" onClick={copy} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-volt/40 hover:text-volt" aria-label="Copiar">
        {copied ? <Check className="h-3.5 w-3.5 text-volt" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
