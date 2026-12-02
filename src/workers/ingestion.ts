import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSecret } from "@/lib/crypto";
import { ingestRepository } from "@/lib/github";
import { isRetryableIngestionError, retryDelaySeconds } from "@/lib/retry";

loadEnvConfig(process.cwd());
const workerId = `${process.env.HOSTNAME ?? "phoenix"}-${randomUUID()}`;
type Job = { id: string; user_id: string | null; owner: string; repo: string; attempts: number; max_attempts: number };
async function stage(job: Job, name: string, progress: number, details: Record<string, unknown> = {}) {
  const admin = createAdminClient();
  const { data, error } = await admin.from("ingestion_jobs").update({ stage: name, progress, details, heartbeat_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", job.id).eq("worker_id", workerId).eq("status", "processing").select("id").maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("This worker no longer owns the ingestion job.");
}
async function persist(job: Job, result: Awaited<ReturnType<typeof ingestRepository>>) {
  const admin = createAdminClient(); const userId = job.user_id;
  if (!userId) {
    await stage(job, "completed", 100, { publicRepository: true, repository: result.metadata, languages: result.languages, files: result.files, commits: result.commits, contributors: result.contributors, branches: result.branches, partial: result.partial, partialReasons: result.partialReasons });
    const { error } = await admin.from("ingestion_jobs").update({ status: "completed", progress: 100, completed_at: new Date().toISOString(), updated_at: new Date().toISOString(), worker_id: null, heartbeat_at: null, error: null }).eq("id", job.id).eq("worker_id", workerId);
    if (error) throw error;
    return;
  }
  await stage(job, "persisting_metadata", 78);
  const { data: repository, error: repoError } = await admin.from("repositories").upsert({ user_id: userId, github_id: result.metadata.id, owner: result.metadata.owner.login, name: result.metadata.name, full_name: result.metadata.full_name, url: result.metadata.html_url, is_private: result.metadata.private, default_branch: result.metadata.default_branch, metadata: result.metadata }, { onConflict: "user_id,github_id" }).select("id").single();
  if (repoError) throw repoError;
  const { data: analysis, error: analysisError } = await admin.from("repository_analyses").upsert({ job_id: job.id, user_id: userId, repository_id: repository.id, status: "processing_git_history", progress: 80, result: { languages: result.languages, treeTruncated: result.treeTruncated, partial: result.partial, partialReasons: result.partialReasons } }, { onConflict: "job_id" }).select("id").single();
  if (analysisError) throw analysisError;
  await admin.from("ingestion_jobs").update({ repository_id: repository.id, analysis_id: analysis.id }).eq("id", job.id).eq("worker_id", workerId);
  await stage(job, "persisting_files", 82, { files: result.files.length });
  for (let offset = 0; offset < result.files.length; offset += 50) {
    const rows = result.files.slice(offset, offset + 50).map((file) => ({ user_id: userId, repository_id: repository.id, path: file.path, extension: file.path.includes(".") ? file.path.slice(file.path.lastIndexOf(".")).toLowerCase() : null, size_bytes: file.size ?? 0, content: result.fileContents.find((source) => source.path === file.path && source.retrieved)?.content.slice(0, 40_000) || null }));
    const { error } = await admin.from("repository_files").upsert(rows, { onConflict: "repository_id,path" }); if (error) throw error;
    await stage(job, "persisting_files", 82 + Math.round((offset + rows.length) / Math.max(1, result.files.length) * 10), { persisted: offset + rows.length, total: result.files.length });
  }
  await stage(job, "persisting_commits", 93, { commits: result.commits.length });
  const commitRows = result.commits.map((c) => ({ user_id: userId, repository_id: repository.id, sha: c.sha, message: c.message, author_name: c.author, github_login: c.githubLogin, committed_at: c.committedAt }));
  for (let i = 0; i < commitRows.length; i += 100) { const { error } = await admin.from("repository_commits").upsert(commitRows.slice(i, i + 100), { onConflict: "repository_id,sha" }); if (error) throw error; }
  await stage(job, "persisting_contributors", 96, { contributors: result.contributors.length });
  const contributorRows = result.contributors.map((c) => ({ user_id: userId, repository_id: repository.id, github_id: c.id, login: c.login, contributions: c.contributions, avatar_url: c.avatar_url, profile_url: c.html_url }));
  for (let i = 0; i < contributorRows.length; i += 100) { const { error } = await admin.from("repository_contributors").upsert(contributorRows.slice(i, i + 100), { onConflict: "repository_id,github_id" }); if (error) throw error; }
  const { error: finalAnalysisError } = await admin.from("repository_analyses").update({ status: "completed", progress: 100, completed_at: new Date().toISOString(), result: { languages: result.languages, files: result.files.length, treeTruncated: result.treeTruncated, partial: result.partial, partialReasons: result.partialReasons, commits: result.commits.length, contributors: result.contributors.length, branches: result.branches.length } }).eq("id", analysis.id).eq("user_id", userId);
  if (finalAnalysisError) throw finalAnalysisError;
  await stage(job, "completed", 100, { metadata: result.metadata, languages: result.languages, files: result.files, commits: result.commits, contributors: result.contributors, branches: result.branches, partial: result.partial, partialReasons: result.partialReasons });
  const { error: completeError } = await admin.from("ingestion_jobs").update({ status: "completed", progress: 100, completed_at: new Date().toISOString(), updated_at: new Date().toISOString(), worker_id: null, heartbeat_at: null, error: null }).eq("id", job.id).eq("worker_id", workerId);
  if (completeError) throw completeError;
}
async function processJob(job: Job) {
  const admin = createAdminClient();
  const heartbeat = setInterval(() => { void admin.from("ingestion_jobs").update({ heartbeat_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", job.id).eq("worker_id", workerId).eq("status", "processing"); }, 20_000);
  try {
    let token: string | undefined;
    if (job.user_id) {
      const { data, error } = await admin.from("github_connections").select("encrypted_access_token").eq("user_id", job.user_id).maybeSingle();
      if (error) throw error;
      if (data) token = decryptSecret(data.encrypted_access_token);
    }
    const onProgress = (name: string, progress: number, details?: Record<string, unknown>) => stage(job, name, progress, details);
    const result = await ingestRepository(job.owner, job.repo, token, onProgress);
    await persist(job, result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Repository ingestion failed.";
    const retry = isRetryableIngestionError(message) && job.attempts < job.max_attempts;
    const backoffSeconds = retryDelaySeconds(job.attempts);
    const { error: failureError } = await admin.from("ingestion_jobs").update({ status: retry ? "pending" : "failed", stage: retry ? "retry_wait" : "failed", run_after: new Date(Date.now() + backoffSeconds * 1000).toISOString(), error: message, updated_at: new Date().toISOString(), worker_id: null, claimed_at: null, heartbeat_at: null }).eq("id", job.id).eq("worker_id", workerId);
    if (failureError) console.error("job_failure_update_failed", { id: job.id, error: failureError.message });
    if (!retry && job.user_id) await admin.from("repository_analyses").update({ status: "failed", error: message }).eq("job_id", job.id).eq("user_id", job.user_id);
    console.error("ingestion_job_failed", { id: job.id, attempts: job.attempts, retry, message });
  } finally { clearInterval(heartbeat); }
}

async function main() {
  console.info("phoenix_ingestion_worker_started", { workerId });
  while (true) {
    try {
      const admin = createAdminClient();
      const { data, error } = await admin.rpc("claim_ingestion_job", { p_worker_id: workerId, p_stale_seconds: 300 });
      if (error) throw error;
      const job = (data as Job[] | null)?.[0];
      if (!job) { await new Promise((resolve) => setTimeout(resolve, 1500)); continue; }
      await processJob(job);
    } catch (error) {
      const missingMigration = typeof error === "object" && error !== null && "code" in error && (error.code === "PGRST205" || error.code === "PGRST202");
      if (missingMigration) console.warn("ingestion_jobs table is missing; apply the Supabase migrations. Public repositories can still use prototype mode.");
      else console.error("ingestion_worker_loop_error", error);
      await new Promise((resolve) => setTimeout(resolve, missingMigration ? 15000 : 5000));
    }
  }
}
void main();
