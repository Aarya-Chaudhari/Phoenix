import { ingestRepository } from "../src/lib/github.ts";

const result = await ingestRepository("octocat", "Hello-World");
console.log(JSON.stringify({ repository: result.metadata.full_name, files: result.files.length, commits: result.commits.length, contributors: result.contributors.length, partial: result.partial }));
