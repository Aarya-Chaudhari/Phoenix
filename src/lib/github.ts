export type GithubRepo = {
  id: number; name: string; full_name: string; owner: { login: string }; description: string | null; html_url: string;
  private: boolean; default_branch: string; created_at: string; updated_at: string;
  stargazers_count: number; forks_count: number; open_issues_count: number;
  language: string | null; license: { spdx_id: string | null; name: string } | null;
};
export type Progress = (stage: string, progress: number, details?: Record<string, unknown>) => Promise<void> | void;
export function parseGithubUrl(input: string) {
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new Error("Enter a valid GitHub repository URL."); }
  if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "github.com") throw new Error("Only https://github.com/owner/repository URLs are supported.");
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length !== 2 || parts.some((part) => part.endsWith(".git"))) throw new Error("Use the repository URL format: https://github.com/owner/repository.");
  return { owner: parts[0], repo: parts[1] };
}
export function repositoryDedupeKey(owner: string, repo: string) { return `${owner}/${repo}`.toLowerCase(); }

export async function githubRequestWithHeaders<T>(path: string, token?: string): Promise<{ data: T; next: string | null }> {
  let response: Response;
  try { response = await fetch(path.startsWith("https://api.github.com/") ? path : `https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, cache: "no-store",
  }); } catch { throw new Error("GitHub network request failed. Check the connection and retry."); }
  if (!response.ok) {
    const responseBody = await response.text().catch(() => "");
    if (response.status === 404) throw new Error("Repository not found or this GitHub identity cannot access it.");
    if (response.status === 429 || (response.status === 403 && (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after") || /rate limit/i.test(responseBody)))) {
      const reset = response.headers.get("x-ratelimit-reset");
      const retryAfter = response.headers.get("retry-after");
      throw new Error(`GitHub API rate limit reached.${retryAfter ? ` Retry after ${retryAfter} seconds.` : reset ? ` Try again after ${new Date(Number(reset) * 1000).toISOString()}.` : " Try again later or connect GitHub."}`);
    }
    if (response.status === 401 || response.status === 403) throw new Error(`GitHub access was denied. Verify that the connected account can read this repository. ${responseBody.slice(0, 200)}`);
    throw new Error(`GitHub returned an error (${response.status}).`);
  }
  const link = response.headers.get("link") ?? "";
  return { data: await response.json() as T, next: link.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null };
}
export async function githubRequest<T>(path: string, token?: string): Promise<T> { return (await githubRequestWithHeaders<T>(path, token)).data; }
export async function githubRequestAll<T>(path: string, token?: string, maxPages = 10) {
  maxPages = Math.max(1, Math.min(100, Number.isFinite(maxPages) ? Math.floor(maxPages) : 10));
  const items: T[] = []; let next: string | null = path.startsWith("https://") ? path : `https://api.github.com${path}`; let pages = 0;
  while (next && pages < maxPages) {
    const page: { data: T[]; next: string | null } = await githubRequestWithHeaders<T[]>(next, token); items.push(...page.data); next = page.next; pages++;
  }
  return { items, partial: next !== null, pages };
}

const excluded = new Set(["node_modules", ".next", "dist", "build", "coverage", "vendor", ".git"]);
const sourceExt = new Set([".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".py", ".java", ".c", ".h", ".cpp", ".hpp", ".go", ".rs", ".php", ".md", ".yml", ".yaml", ".toml", ".json", ".xml", ".gradle"]);
const important = new Set(["package.json", "requirements.txt", "pyproject.toml", "pom.xml", "build.gradle", "cargo.toml", "go.mod", "dockerfile", "docker-compose.yml", "readme", "readme.md", "license", "makefile", ".gitignore"]);
type TreeItem = { path: string; type: string; size?: number; sha: string; url?: string };

export async function ingestRepository(owner: string, repo: string, token?: string, progress: Progress = () => {}, limits: { fileLimit?: number; sourceLimit?: number; pagesLimit?: number } = {}) {
  const bounded = (value: string | number | undefined, fallback: number, max: number) => Math.max(1, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : fallback));
  const fileLimit = bounded(process.env.PHOENIX_MAX_FILES ?? limits.fileLimit, 500, 5000);
  const sourceLimit = bounded(process.env.PHOENIX_MAX_SOURCE_FILES ?? limits.sourceLimit, 100, 500);
  const pagesLimit = bounded(process.env.PHOENIX_MAX_API_PAGES ?? limits.pagesLimit, 10, 100);
  const encoded = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  await progress("fetching_metadata", 8);
  const metadata = await githubRequest<GithubRepo>(`/repos/${encoded}`, token);
  await progress("crawling_repository", 18);
  const root = await githubRequest<{ tree: TreeItem[]; truncated: boolean }>(`/repos/${encoded}/git/trees/${encodeURIComponent(metadata.default_branch)}?recursive=1`, token);
  let allTree = root.tree; let treePartial = false;
  if (root.truncated) {
    allTree = [];
    const queue = [{ sha: metadata.default_branch, path: "" }]; let cursor = 0;
    while (cursor < queue.length && allTree.length < fileLimit * 12) {
      const current = queue[cursor++];
      const branchSha = current.path ? current.sha : (await githubRequest<{ commit: { commit: { tree: { sha: string } } } }>(`/repos/${encoded}/commits/${encodeURIComponent(metadata.default_branch)}`, token)).commit.commit.tree.sha;
      const subtree = await githubRequest<{ tree: TreeItem[]; truncated: boolean }>(`/repos/${encoded}/git/trees/${encodeURIComponent(branchSha)}`, token);
      for (const entry of subtree.tree) {
        const path = current.path ? `${current.path}/${entry.path}` : entry.path;
        if (entry.type === "tree") { if (!path.split("/").some((part) => excluded.has(part))) queue.push({ sha: entry.sha, path }); } else allTree.push({ ...entry, path });
      }
      treePartial ||= subtree.truncated;
    }
    if (cursor < queue.length || allTree.length >= fileLimit * 12) treePartial = true;
  }
  const candidates = allTree.filter((item) => item.type === "blob" && item.size !== undefined && item.size <= 512_000 && !item.path.split("/").some((p) => excluded.has(p)) && (sourceExt.has(item.path.slice(item.path.lastIndexOf(".")).toLowerCase()) || important.has(item.path.split("/").pop()!.toLowerCase())));
  const files = candidates.slice(0, fileLimit);
  treePartial ||= candidates.length > files.length;
  await progress("extracting_files", 35, { discovered: files.length, limit: fileLimit, partial: treePartial });
  const contents: Array<{ path: string; content: string; retrieved: boolean }> = [];
  const downloadable = files.filter((file) => (file.size ?? 0) <= 150_000).slice(0, sourceLimit);
  const sourceLimitPartial = downloadable.length < files.length;
  for (let i = 0; i < downloadable.length; i += 8) {
    const chunk = await Promise.all(downloadable.slice(i, i + 8).map(async (file) => {
      try {
        const response = await githubRequest<{ content: string; encoding: string }>(`/repos/${encoded}/contents/${file.path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(metadata.default_branch)}`, token);
        return { path: file.path, content: response.encoding === "base64" ? Buffer.from(response.content, "base64").toString("utf8") : "", retrieved: true };
      } catch { return { path: file.path, content: "", retrieved: false }; }
    }));
    contents.push(...chunk);
    await progress("extracting_files", Math.min(60, 35 + Math.round((contents.length / Math.max(1, downloadable.length)) * 25)), { extracted: contents.length, total: downloadable.length, partial: treePartial });
  }
  await progress("fetching_commits", 64);
  const commitsResult = await githubRequestAll<{ sha: string; commit: { message: string; author: { name: string; date: string } | null }; author: { login: string } | null }>(`/repos/${encoded}/commits?per_page=100`, token, pagesLimit);
  await progress("fetching_contributors", 72);
  const contributorsResult = await githubRequestAll<{ id: number; login: string; contributions: number; avatar_url: string; html_url: string }>(`/repos/${encoded}/contributors?per_page=100`, token, pagesLimit);
  const branchesResult = await githubRequestAll<{ name: string; protected: boolean }>(`/repos/${encoded}/branches?per_page=100`, token, pagesLimit);
  const languages = await githubRequest<Record<string, number>>(`/repos/${encoded}/languages`, token);
  const inaccessibleFiles = contents.filter((entry) => !entry.retrieved).length;
  const partial = treePartial || commitsResult.partial || contributorsResult.partial || branchesResult.partial || files.length < candidates.length || sourceLimitPartial || inaccessibleFiles > 0;
  return {
    metadata, languages, files, treeTruncated: treePartial, partial,
    partialReasons: [treePartial ? "Repository tree exceeded configured crawl limits or a subtree response was truncated." : null, files.length < candidates.length ? "Relevant file limit reached." : null, sourceLimitPartial ? "Source download count or size limit reached." : null, commitsResult.partial ? "Commit history page limit reached." : null, contributorsResult.partial ? "Contributor page limit reached." : null, branchesResult.partial ? "Branch page limit reached." : null, inaccessibleFiles ? `${inaccessibleFiles} source files could not be retrieved.` : null].filter(Boolean),
    commits: commitsResult.items.map((c) => ({ sha: c.sha, message: c.commit.message, author: c.commit.author?.name ?? "Unknown", githubLogin: c.author?.login ?? null, committedAt: c.commit.author?.date ?? null })),
    contributors: contributorsResult.items, branches: branchesResult.items, fileContents: contents,
    pagination: { commitPages: commitsResult.pages, contributorPages: contributorsResult.pages, branchPages: branchesResult.pages },
  };
}
