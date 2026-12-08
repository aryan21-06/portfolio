export type NavIndex = {
  projects: string[];
  blogs: string[];
};

export type CommandResult =
  | { kind: "navigate"; route: string }
  | { kind: "clear" }
  | { kind: "local"; output: "help" | "pwd" | "coffee" | "ls" | "info"; lines?: string[]; message?: string }
  | { kind: "error"; message: string };

const SECTIONS = ["about", "skills", "experience", "projects", "blogs"] as const;

export function promptPathForRoute(pathname: string): string {
  if (pathname === "/projects" || pathname.startsWith("/projects/")) return "~/projects";
  if (pathname === "/blogs" || pathname.startsWith("/blogs/")) return "~/blogs";
  if (pathname === "/skills") return "~/skills";
  if (pathname === "/experience") return "~/experience";
  if (pathname === "/about") return "~/about";
  if (pathname === "/resume") return "~/resume";
  return "~";
}

export function autoCommandForRoute(pathname: string): string | undefined {
  if (pathname === "/skills") return "cd skills && ls";
  if (pathname === "/projects") return "cd projects && ls";
  if (pathname.startsWith("/projects/")) {
    return `cd projects && cat ${pathname.split("/").pop()}`;
  }
  if (pathname === "/experience") return "cd experience && ls";
  if (pathname === "/blogs") return "cd blogs && ls";
  if (pathname.startsWith("/blogs/")) {
    return `cd blogs && cat ${pathname.split("/").pop()}`;
  }
  if (pathname === "/about") return "about";
  if (pathname === "/resume") return "cat skills/* experience/* projects/*";
  return undefined;
}

export function parentPath(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 1) return "/";
  return `/${segments.slice(0, -1).join("/")}`;
}

export function resolveCommand(
  raw: string,
  pathname: string,
  navIndex: NavIndex
): CommandResult {
  let normalized = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!normalized) {
    return { kind: "error", message: "empty command" };
  }

  if (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }

  if (normalized === "clear") {
    return { kind: "clear" };
  }

  if (normalized === "help" || normalized === "man") {
    return { kind: "local", output: "help" };
  }

  if (normalized === "pwd") {
    return { kind: "local", output: "pwd", lines: [promptPathForRoute(pathname)] };
  }

  if (normalized === "sudo make coffee") {
    return { kind: "local", output: "coffee" };
  }

  if (normalized === "home" || normalized === "cd" || normalized === "cd ~" || normalized === "cd /") {
    return { kind: "navigate", route: "/" };
  }

  if (normalized === "cd ..") {
    if (pathname === "/") {
      return { kind: "local", output: "info", message: "already at home directory (~)." };
    }
    return { kind: "navigate", route: parentPath(pathname) };
  }

  if (normalized === "about" || normalized === "whoami" || normalized === "cd about" || normalized === "cd about/") {
    return { kind: "navigate", route: "/about" };
  }

  if (normalized === "admin" || normalized === "cd admin") {
    return { kind: "navigate", route: "/admin" };
  }

  if (
    normalized === "resume" ||
    normalized === "overview" ||
    normalized === "cat skills/* experience/* projects/*" ||
    normalized === "cat skills/* projects/* experience/*" ||
    normalized === "cat experience/* skills/* projects/*" ||
    normalized === "cat experience/* projects/* skills/*" ||
    normalized === "cat projects/* skills/* experience/*" ||
    normalized === "cat projects/* experience/* skills/*" ||
    normalized === "cat skills experience projects"
  ) {
    return { kind: "navigate", route: "/resume" };
  }

  // `ls` in current directory or `ls <section>`
  if (normalized === "ls") {
    if (pathname === "/") {
      return {
        kind: "local",
        output: "ls",
        lines: ["./about/", "./skills/", "./projects/", "./experience/", "./blogs/", "./resume"],
      };
    }
    if (pathname.startsWith("/projects/")) {
      return { kind: "navigate", route: "/projects" };
    }
    if (pathname.startsWith("/blogs/")) {
      return { kind: "navigate", route: "/blogs" };
    }
    return { kind: "navigate", route: pathname };
  }

  const lsSectionMatch = normalized.match(/^ls (about|skills|experience|projects|blogs)$/);
  if (lsSectionMatch) {
    return { kind: "navigate", route: `/${lsSectionMatch[1]}` };
  }

  // `cd <section>` or `cd <section> && ls`
  const cdSectionMatch = normalized.match(
    /^cd (skills|projects|experience|blogs)(?:\/)?(?: && ls)?$/
  );
  if (cdSectionMatch) {
    return { kind: "navigate", route: `/${cdSectionMatch[1]}` };
  }

  // Explicit `cat projects/<slug>`, `cat projects <slug>`, `cd projects && cat <slug>`
  const projectMatch = normalized.match(
    /^(?:cat projects\/|cat projects |cd projects\/? && cat )([a-z0-9-]+)$/
  );
  if (projectMatch) {
    return { kind: "navigate", route: `/projects/${projectMatch[1]}` };
  }

  // Explicit `cat blogs/<slug>`, `cat blogs <slug>`, `cd blogs && cat <slug>`
  const blogMatch = normalized.match(
    /^(?:cat blogs\/|cat blogs |cd blogs\/? && cat )([a-z0-9-]+)$/
  );
  if (blogMatch) {
    return { kind: "navigate", route: `/blogs/${blogMatch[1]}` };
  }

  // Context-aware `cat <slug>`
  const bareCatMatch = normalized.match(/^cat ([a-z0-9-]+)$/);
  if (bareCatMatch) {
    const slug = bareCatMatch[1];

    if (slug === "resume" || slug === "overview") {
      return { kind: "navigate", route: "/resume" };
    }
    if (slug === "about") {
      return { kind: "navigate", route: "/about" };
    }
    if (pathname === "/projects" || pathname.startsWith("/projects/")) {
      return { kind: "navigate", route: `/projects/${slug}` };
    }
    if (pathname === "/blogs" || pathname.startsWith("/blogs/")) {
      return { kind: "navigate", route: `/blogs/${slug}` };
    }
    if (navIndex.projects.includes(slug)) {
      return { kind: "navigate", route: `/projects/${slug}` };
    }
    if (navIndex.blogs.includes(slug)) {
      return { kind: "navigate", route: `/blogs/${slug}` };
    }
    return {
      kind: "error",
      message: `cat: ${slug}: No such file in ${promptPathForRoute(pathname)}. Try 'cat projects/<slug>' or 'cat blogs/<slug>'.`,
    };
  }

  return {
    kind: "error",
    message: `command not found: ${normalized}`,
  };
}

export function getCompletions(
  input: string,
  pathname: string,
  navIndex: NavIndex
): string[] {
  const raw = input.toLowerCase();
  const trimmed = raw.trimStart();
  if (!trimmed) return [];

  const baseCommands = [
    "help",
    "about",
    "whoami",
    "ls",
    "pwd",
    "cd ..",
    "cd ~",
    "cd skills",
    "cd projects",
    "cd experience",
    "cd blogs",
    "resume",
    "home",
    "clear",
    "sudo make coffee",
    ...SECTIONS.map((s) => `ls ${s}`),
  ];

  const catTargets: string[] = [
    ...navIndex.projects.map((slug) => `cat projects/${slug}`),
    ...navIndex.blogs.map((slug) => `cat blogs/${slug}`),
  ];

  if (pathname === "/projects" || pathname.startsWith("/projects/")) {
    catTargets.push(...navIndex.projects.map((slug) => `cat ${slug}`));
  } else if (pathname === "/blogs" || pathname.startsWith("/blogs/")) {
    catTargets.push(...navIndex.blogs.map((slug) => `cat ${slug}`));
  }

  const allCandidates = Array.from(new Set([...baseCommands, ...catTargets]));
  return allCandidates.filter((candidate) => candidate.startsWith(trimmed));
}
