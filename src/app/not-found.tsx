import Link from "next/link";

export default function NotFound() {
  return (
    <main className="terminal-app">
      <section className="terminal-window">
        <div className="terminal-body">
          <div className="error-output">
            <strong>404</strong> path not found. Return to{" "}
            <Link href="/">~ home</Link>.
          </div>
        </div>
      </section>
    </main>
  );
}
