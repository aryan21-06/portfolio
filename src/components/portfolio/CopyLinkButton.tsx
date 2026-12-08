"use client";

import { useState } from "react";

export default function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  function copyLink() {
    void navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <button type="button" onClick={copyLink}>
      {copied ? "copied link!" : "copy link"} <span aria-hidden="true">-&gt;</span>
    </button>
  );
}
