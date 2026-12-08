"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyCodeButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    if (!text) return;
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <button
      type="button"
      className="code-copy-btn"
      onClick={handleCopy}
      aria-label="Copy code snippet"
    >
      {copied ? (
        <>
          <Check size={12} aria-hidden="true" />
          <span>copied</span>
        </>
      ) : (
        <>
          <Copy size={12} aria-hidden="true" />
          <span>copy</span>
        </>
      )}
    </button>
  );
}
