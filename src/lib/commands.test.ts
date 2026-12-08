import { describe, expect, it } from "bun:test";
import {
  autoCommandForRoute,
  getCompletions,
  parentPath,
  promptPathForRoute,
  resolveCommand,
  type NavIndex,
} from "./commands";

const navIndex: NavIndex = {
  projects: ["cosmikerp", "prayog", "swar"],
  blogs: ["om-namah-shivay", "building-cache"],
};

describe("commands registry", () => {
  it("computes prompt paths and auto commands", () => {
    expect(promptPathForRoute("/")).toBe("~");
    expect(promptPathForRoute("/projects/cosmikerp")).toBe("~/projects");
    expect(promptPathForRoute("/blogs/om-namah-shivay")).toBe("~/blogs");
    expect(autoCommandForRoute("/")).toBeUndefined();
    expect(autoCommandForRoute("/projects")).toBe("cd projects && ls");
    expect(autoCommandForRoute("/blogs/om-namah-shivay")).toBe("cd blogs && cat om-namah-shivay");
  });

  it("navigates sections and handles trailing slashes & chaining", () => {
    expect(resolveCommand("cd projects", "/", navIndex)).toEqual({
      kind: "navigate",
      route: "/projects",
    });
    expect(resolveCommand("cd blogs/ && ls", "/", navIndex)).toEqual({
      kind: "navigate",
      route: "/blogs",
    });
    expect(resolveCommand("ls skills", "/", navIndex)).toEqual({
      kind: "navigate",
      route: "/skills",
    });
  });

  it("handles context-aware cat <slug>", () => {
    expect(resolveCommand("cat cosmikerp", "/projects", navIndex)).toEqual({
      kind: "navigate",
      route: "/projects/cosmikerp",
    });
    expect(resolveCommand("cat om-namah-shivay", "/blogs", navIndex)).toEqual({
      kind: "navigate",
      route: "/blogs/om-namah-shivay",
    });
    expect(resolveCommand("cat building-cache", "/", navIndex)).toEqual({
      kind: "navigate",
      route: "/blogs/building-cache",
    });
    expect(resolveCommand("cat unknown-slug", "/", navIndex).kind).toBe("error");
  });

  it("handles cd .., home, cd ~, pwd, clear, and local commands", () => {
    expect(parentPath("/projects/cosmikerp")).toBe("/projects");
    expect(parentPath("/projects")).toBe("/");
    expect(resolveCommand("cd ..", "/projects/cosmikerp", navIndex)).toEqual({
      kind: "navigate",
      route: "/projects",
    });
    expect(resolveCommand("cd ..", "/", navIndex)).toEqual({
      kind: "local",
      output: "info",
      message: "already at home directory (~).",
    });
    expect(resolveCommand("cd ~", "/blogs", navIndex)).toEqual({
      kind: "navigate",
      route: "/",
    });
    expect(resolveCommand("pwd", "/projects", navIndex)).toEqual({
      kind: "local",
      output: "pwd",
      lines: ["~/projects"],
    });
    expect(resolveCommand("clear", "/", navIndex)).toEqual({ kind: "clear" });
    expect(resolveCommand("sudo make coffee", "/", navIndex)).toEqual({
      kind: "local",
      output: "coffee",
    });
  });

  it("provides tab completions including slugs", () => {
    expect(getCompletions("cat proj", "/", navIndex)).toContain("cat projects/cosmikerp");
    expect(getCompletions("cat cos", "/projects", navIndex)).toContain("cat cosmikerp");
    expect(getCompletions("cd b", "/", navIndex)).toEqual(["cd blogs"]);
  });
});
