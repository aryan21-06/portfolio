import React from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import CopyCodeButton from "@/src/components/portfolio/CopyCodeButton";
import { normalizeImageUrl } from "@/src/lib/media/normalize";

function extractText(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

export default function MarkdownContent({ content }: { content: string }) {
  if (!content.trim()) return null;

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          a({ href = "", children, ...props }) {
            if (href.startsWith("/")) {
              return <Link href={href}>{children}</Link>;
            }
            return (
              <a href={href} target="_blank" rel="noreferrer" {...props}>
                {children}
              </a>
            );
          },
          img({ src, alt }) {
            const normalized = normalizeImageUrl(typeof src === "string" ? src : "");
            if (!normalized) return null;
            return (
              <figure className="md-figure">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={normalized} alt={alt ?? ""} loading="lazy" />
                {alt ? <figcaption>{alt}</figcaption> : null}
              </figure>
            );
          },
          pre({ children }) {
            const firstChild = Array.isArray(children) ? children[0] : children;
            let language = "text";
            let rawText = extractText(children);

            if (React.isValidElement<{ className?: string; children?: React.ReactNode }>(firstChild)) {
              const match = firstChild.props.className?.match(/language-([a-z0-9_-]+)/i);
              if (match?.[1]) {
                language = match[1];
              }
              rawText = extractText(firstChild.props.children);
            }

            return (
              <div className="code-block">
                <div className="code-block-header">
                  <span>{language}</span>
                  <CopyCodeButton text={rawText.replace(/\n$/, "")} />
                </div>
                <pre>{children}</pre>
              </div>
            );
          },
          table({ children }) {
            return (
              <div className="md-table-wrap">
                <table>{children}</table>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
