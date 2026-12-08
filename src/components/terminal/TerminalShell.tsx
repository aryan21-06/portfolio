"use client";

import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  autoCommandForRoute,
  getCompletions,
  promptPathForRoute,
  resolveCommand,
  type NavIndex,
} from "@/src/lib/commands";

const SUGGESTIONS = [
  "home",
  "help",
  "about",
  "cd projects",
  "cd blogs",
  "cd experience",
  "cd skills",
  "resume",
];

const HISTORY_STORAGE_KEY = "portfolio:cmd-history";
const MAX_STORED_COMMANDS = 40;

type TranscriptEntry =
  | {
    id: string;
    command: string;
    promptPath: string;
    kind: "nav";
    route: string;
  }
  | {
    id: string;
    command: string;
    promptPath: string;
    kind: "help";
  }
  | {
    id: string;
    command: string;
    promptPath: string;
    kind: "coffee";
  }
  | {
    id: string;
    command: string;
    promptPath: string;
    kind: "lines";
    lines: string[];
  }
  | {
    id: string;
    command: string;
    promptPath: string;
    kind: "info" | "error";
    message: string;
  };

export default function TerminalShell({
  children,
  navIndex,
}: {
  children: ReactNode;
  navIndex: NavIndex;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const promptPath = promptPathForRoute(pathname);
  const routeAutoCommand = autoCommandForRoute(pathname);

  const entrySequence = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const shouldScrollOnCommand = useRef(false);

  const [input, setInput] = useState("");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const commandHistoryRef = useRef<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [completionIndex, setCompletionIndex] = useState(0);

  // Hydrate typed command history once on mount (doesn't affect render output)
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          commandHistoryRef.current = parsed.filter(
            (item): item is string => typeof item === "string"
          );
        }
      }
    } catch {
      // Ignore sessionStorage access errors
    }
  }, []);

  // Only scroll to bottom when the user runs a local/error command
  useEffect(() => {
    if (!shouldScrollOnCommand.current) return;
    shouldScrollOnCommand.current = false;
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [transcript]);

  const completions = useMemo(
    () => getCompletions(input, pathname, navIndex),
    [input, pathname, navIndex]
  );

  const topCompletion =
    completions.length > 0 ? completions[completionIndex % completions.length] : "";

  const ghostSuffix =
    input.trim().length > 0 &&
      topCompletion.startsWith(input.toLowerCase()) &&
      topCompletion.length > input.length
      ? topCompletion.slice(input.length)
      : "";

  function nextEntryId() {
    return `entry-${entrySequence.current++}`;
  }

  function recordTypedCommand(command: string) {
    const prev = commandHistoryRef.current;
    const deduped = prev[prev.length - 1] === command ? prev : [...prev, command];
    const trimmed = deduped.slice(-MAX_STORED_COMMANDS);
    commandHistoryRef.current = trimmed;
    try {
      window.sessionStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore sessionStorage quota errors
    }
  }

  function execute(rawCommand: string) {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    recordTypedCommand(trimmed);
    setInput("");
    setHistoryIndex(-1);
    setCompletionIndex(0);

    const result = resolveCommand(trimmed, pathname, navIndex);

    if (result.kind === "clear") {
      setTranscript([]);
      return;
    }

    if (result.kind === "navigate") {
      setTranscript((prev) => [
        ...prev.slice(-12),
        {
          id: nextEntryId(),
          command: trimmed,
          promptPath,
          kind: "nav",
          route: result.route,
        },
      ]);

      if (result.route !== pathname) {
        router.push(result.route);
      } else {
        router.refresh();
      }
      return;
    }

    shouldScrollOnCommand.current = true;

    if (result.kind === "local") {
      if (result.output === "help") {
        setTranscript((prev) => [
          ...prev,
          { id: nextEntryId(), command: trimmed, promptPath, kind: "help" },
        ]);
        return;
      }

      if (result.output === "coffee") {
        setTranscript((prev) => [
          ...prev,
          { id: nextEntryId(), command: trimmed, promptPath, kind: "coffee" },
        ]);
        return;
      }

      if (result.output === "info") {
        setTranscript((prev) => [
          ...prev,
          {
            id: nextEntryId(),
            command: trimmed,
            promptPath,
            kind: "info",
            message: result.message ?? "",
          },
        ]);
        return;
      }

      setTranscript((prev) => [
        ...prev,
        {
          id: nextEntryId(),
          command: trimmed,
          promptPath,
          kind: "lines",
          lines: result.lines ?? [],
        },
      ]);
      return;
    }

    setTranscript((prev) => [
      ...prev,
      {
        id: nextEntryId(),
        command: trimmed,
        promptPath,
        kind: "error",
        message: result.message,
      },
    ]);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    execute(input);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Tab") {
      if (completions.length > 0) {
        event.preventDefault();
        const match = completions[completionIndex % completions.length];
        setInput(match);
        setCompletionIndex((idx) => idx + 1);
      }
      return;
    }

    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
      return;
    }

    event.preventDefault();
    const history = commandHistoryRef.current;
    if (!history.length) return;

    const nextIndex =
      event.key === "ArrowUp"
        ? Math.min(historyIndex + 1, history.length - 1)
        : Math.max(historyIndex - 1, -1);

    setHistoryIndex(nextIndex);
    setCompletionIndex(0);
    setInput(
      nextIndex === -1
        ? ""
        : history[history.length - 1 - nextIndex]
    );
  }

  return (
    <main className="terminal-app">
      <section className="terminal-window" aria-label="Interactive portfolio terminal">
        <header className="window-bar">
          <div className="window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>

          <span className="window-title">
            aryan21 — bash — {promptPath}
          </span>

          <nav className="window-nav" aria-label="Quick navigation" color="yellow">
            <Link href="/" className={pathname === "/" ? "active" : ""}>
              home
            </Link>
            <Link href="/projects" className={pathname.startsWith("/projects") ? "active" : ""}>
              projects
            </Link>
            <Link href="/blogs" className={pathname.startsWith("/blogs") ? "active" : ""}>
              blogs
            </Link>
            <Link href="/resume" className={pathname === "/resume" ? "active" : ""}>
              resume
            </Link>
          </nav>
        </header>

        <div className="terminal-body">
          {/* COMPACT BOOT HEADER */}
          <div className="boot-header">
            <div className="boot-line">
              <span className="prompt-mark">&gt;</span>
              <span>hello, human.</span>
              <span className="cursor-block" aria-hidden="true" />
            </div>
            <p className="boot-sub">
              Type <code>help</code> or press <code>Tab</code> to navigate via shell — or click any link directly.
            </p>
          </div>

          <div className="terminal-divider" />

          {/* CURRENT ROUTE OUTPUT (ALWAYS LIVE RSC CHILDREN) */}
          <div className="active-route-section">
            {routeAutoCommand && (
              <div className="route-command-bar">
                <div className="command-echo">
                  <span className="prompt-mark">&gt;</span>
                  <span>{promptPath} $</span>
                  <strong>{routeAutoCommand}</strong>
                </div>
                <div className="route-breadcrumbs">
                  <Link href="/">~/</Link>
                  {pathname.startsWith("/projects/") && (
                    <>
                      <span>/</span>
                      <Link href="/projects">projects</Link>
                    </>
                  )}
                  {pathname.startsWith("/blogs/") && (
                    <>
                      <span>/</span>
                      <Link href="/blogs">blogs</Link>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="route-output">{children}</div>
          </div>

          {/* TRANSIENT LOCAL TRANSCRIPT (HELP / PWD / ERRORS / NAV BREADCRUMBS) */}
          {transcript.length > 0 && (
            <div className="terminal-transcript" aria-live="polite">
              {transcript.map((entry) => (
                <div className="history-entry" key={entry.id}>
                  <div className="command-echo">
                    <span className="prompt-mark">&gt;</span>
                    <span>{entry.promptPath} $</span>
                    <strong>{entry.command}</strong>
                  </div>

                  <div className="command-output">
                    {entry.kind === "help" && <HelpOutput />}

                    {entry.kind === "coffee" && (
                      <div className="coffee-output">
                        <span className="coffee-cup" aria-hidden="true">
                          [c(_)]
                        </span>
                        <div>
                          <strong>brewing virtual espresso...</strong>
                          <p>Permission granted. 200 OK — fuel ready.</p>
                        </div>
                      </div>
                    )}

                    {entry.kind === "lines" && (
                      <div className="lines-output">
                        {entry.lines.map((line) => (
                          <span key={line}>{line}</span>
                        ))}
                      </div>
                    )}

                    {entry.kind === "info" && (
                      <p className="output-intro">{entry.message}</p>
                    )}

                    {entry.kind === "nav" && (
                      <p className="nav-trace">
                        -&gt; navigated to <Link href={entry.route}>{entry.route}</Link>
                      </p>
                    )}

                    {entry.kind === "error" && (
                      <p className="error-output">
                        {entry.message}. Try{" "}
                        <button type="button" onClick={() => execute("help")}>
                          help
                        </button>
                        .
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* COMMAND INPUT */}
          <form className="command-form" onSubmit={onSubmit}>
            <span className="prompt-mark">&gt;</span>
            <span className="input-path">{promptPath} $</span>
            <div className="input-wrapper">
              <div className="input-ghost" aria-hidden="true">
                <span className="ghost-typed">{input}</span>
                {ghostSuffix && <span className="ghost-hint">{ghostSuffix}</span>}
              </div>
              <input
                ref={inputRef}
                aria-label="Terminal command"
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  setCompletionIndex(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="type a command (e.g. help, cd projects, cat ... )..."
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <button type="submit" className="run-btn">
              run
            </button>
          </form>

          {/* SUGGESTIONS */}
          <div className="suggestion-bar">
            <span className="suggestion-label">TRY</span>
            {
              SUGGESTIONS.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion}
                  onClick={() => execute(suggestion)}
                >
                  {suggestion}
                </button>
              ))
            }
            {
              transcript.length > 0 && (
                <button type="button" onClick={() => execute("clear")}>
                  clear
                </button>
              )
            }
          </div>

          <div ref={terminalEndRef} />
        </div>
      </section>
    </main>
  );
}

function HelpOutput() {
  return (
    <div className="help-output">
      <p className="output-intro">
        Available commands (press <code>Tab</code> to autocomplete slugs &amp; paths, <code>↑/↓</code> for history):
      </p>

      <div className="command-list">
        <div>
          <code>home / cd ~</code>
          <span>return to the MOTD dashboard</span>
        </div>
        <div>
          <code>about / whoami</code>
          <span>read bio, status, and links</span>
        </div>
        <div>
          <code>cd projects | blogs | experience | skills</code>
          <span>open a section directory</span>
        </div>
        <div>
          <code>cat projects/&lt;slug&gt; | blogs/&lt;slug&gt;</code>
          <span>open a project or blog post (or just cat &lt;slug&gt; inside a dir)</span>
        </div>
        <div>
          <code>resume / overview</code>
          <span>consolidated screening view</span>
        </div>
        <div>
          <code>ls / pwd / cd ..</code>
          <span>inspect or move between directories</span>
        </div>
        <div>
          <code>clear</code>
          <span>clear local command transcript</span>
        </div>
        <div>
          <code>sudo make coffee</code>
          <span>brew a quick cup</span>
        </div>
      </div>
    </div>
  );
}
