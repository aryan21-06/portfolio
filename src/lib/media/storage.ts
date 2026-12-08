import "server-only";

export type UploadImageInput = {
  buffer: Buffer;
  filename: string;
  contentType: string;
  folder: "blogs" | "projects" | "about";
};

export type UploadedMedia = {
  url: string;
  path: string;
  sha: string;
};

export type MediaStorageStatus = {
  configured: boolean;
  owner: string;
  repo: string;
  branch: string;
};

export interface MediaStorageAdapter {
  uploadImage(input: UploadImageInput): Promise<UploadedMedia>;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

function sanitizeBaseName(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, "");
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return clean || "image";
}

function getGitHubConfig() {
  const token = process.env.GITHUB_MEDIA_TOKEN?.trim() ?? "";
  const owner =
    process.env.GITHUB_MEDIA_OWNER?.trim() ||
    process.env.VERCEL_GIT_REPO_OWNER?.trim() ||
    "aryan21-06";
  const repo =
    process.env.GITHUB_MEDIA_REPO?.trim() ||
    process.env.VERCEL_GIT_REPO_SLUG?.trim() ||
    "portfolio";
  const branch = process.env.GITHUB_MEDIA_BRANCH?.trim() || "media";
  const cdnMode: "jsdelivr" | "raw" =
    process.env.GITHUB_MEDIA_CDN === "raw" ? "raw" : "jsdelivr";

  return { token, owner, repo, branch, cdnMode };
}

export function getMediaStorageStatus(): MediaStorageStatus {
  const { token, owner, repo, branch } = getGitHubConfig();
  return {
    configured: Boolean(token),
    owner,
    repo,
    branch,
  };
}

class GitHubMediaStorageAdapter implements MediaStorageAdapter {
  private headers(token: string) {
    return {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    };
  }

  private async ensureBranchExists(
    token: string,
    owner: string,
    repo: string,
    branch: string
  ) {
    const refUrl = `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`;
    const refRes = await fetch(refUrl, { headers: this.headers(token), cache: "no-store" });
    if (refRes.ok) return;

    if (refRes.status !== 404) {
      const detail = await refRes.text();
      throw new Error(`Failed to verify GitHub media branch (${refRes.status}): ${detail}`);
    }

    const repoUrl = `https://api.github.com/repos/${owner}/${repo}`;
    const repoRes = await fetch(repoUrl, { headers: this.headers(token), cache: "no-store" });
    if (!repoRes.ok) {
      throw new Error(`Failed to read GitHub repository metadata (${repoRes.status}).`);
    }
    const repoJson = (await repoRes.json()) as { default_branch: string };

    const defaultRefUrl = `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(repoJson.default_branch)}`;
    const defaultRefRes = await fetch(defaultRefUrl, {
      headers: this.headers(token),
      cache: "no-store",
    });
    if (!defaultRefRes.ok) {
      throw new Error(`Failed to read default branch head (${defaultRefRes.status}).`);
    }
    const defaultRefJson = (await defaultRefRes.json()) as { object: { sha: string } };

    const createRefUrl = `https://api.github.com/repos/${owner}/${repo}/git/refs`;
    const createRes = await fetch(createRefUrl, {
      method: "POST",
      headers: this.headers(token),
      body: JSON.stringify({
        ref: `refs/heads/${branch}`,
        sha: defaultRefJson.object.sha,
      }),
    });

    if (!createRes.ok && createRes.status !== 422) {
      const detail = await createRes.text();
      throw new Error(`Failed to create GitHub media branch '${branch}': ${detail}`);
    }
  }

  async uploadImage(input: UploadImageInput): Promise<UploadedMedia> {
    const { token, owner, repo, branch, cdnMode } = getGitHubConfig();
    if (!token) {
      throw new Error(
        `GitHub image upload requires GITHUB_MEDIA_TOKEN in .env.local (fine-grained PAT for ${owner}/${repo} with Contents: Read and write). You can still paste any image URL or Google Drive link.`
      );
    }

    await this.ensureBranchExists(token, owner, repo, branch);

    const ext = MIME_TO_EXT[input.contentType] ?? "png";
    const now = new Date();
    const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const safeName = sanitizeBaseName(input.filename);
    const repoPath = `uploads/${input.folder}/${ym}/${Date.now()}-${safeName}.${ext}`;

    const putUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}`;
    const res = await fetch(putUrl, {
      method: "PUT",
      headers: this.headers(token),
      body: JSON.stringify({
        message: `chore(media): upload ${safeName}.${ext}`,
        content: input.buffer.toString("base64"),
        branch,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`GitHub media upload failed (${res.status}): ${detail}`);
    }

    const payload = (await res.json()) as {
      content?: { sha?: string; path?: string };
      commit?: { sha?: string };
    };

    const commitSha = payload.commit?.sha ?? branch;
    const fileSha = payload.content?.sha ?? "";

    const url =
      cdnMode === "raw"
        ? `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${repoPath}`
        : `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${commitSha}/${repoPath}`;

    return { url, path: repoPath, sha: fileSha };
  }
}

let cachedAdapter: MediaStorageAdapter | null = null;

export function getMediaStorage(): MediaStorageAdapter {
  if (!cachedAdapter) {
    cachedAdapter = new GitHubMediaStorageAdapter();
  }
  return cachedAdapter;
}
