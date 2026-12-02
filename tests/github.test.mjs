import test from "node:test";
import assert from "node:assert/strict";
import { githubRequestAll, githubRequest, ingestRepository, parseGithubUrl, repositoryDedupeKey } from "../src/lib/github.ts";
import { decryptSecret, encryptSecret } from "../src/lib/crypto.ts";
import { isRetryableIngestionError, retryDelaySeconds } from "../src/lib/retry.ts";

test("accepts standard GitHub repository URLs", () => {
  assert.deepEqual(parseGithubUrl("https://github.com/vercel/next.js"), { owner: "vercel", repo: "next.js" });
});
test("rejects non-GitHub, non-HTTPS, and non-repository URLs", () => {
  for (const value of ["not a url", "http://github.com/a/b", "https://evil.example/a/b", "https://github.com/a", "https://github.com/a/b/issues"]) assert.throws(() => parseGithubUrl(value));
});
test("repository dedupe keys ignore GitHub owner/repository casing", () => {
  assert.equal(repositoryDedupeKey("Acme", "Phoenix"), repositoryDedupeKey("acme", "phoenix"));
});
test("encrypts tokens with authenticated encryption and round trips", () => {
  process.env.GITHUB_TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  const encrypted = encryptSecret("github_pat_secret");
  assert.notEqual(encrypted, "github_pat_secret");
  assert.equal(decryptSecret(encrypted), "github_pat_secret");
  const [iv, tag, ciphertext] = encrypted.split(".");
  assert.throws(() => decryptSecret(`${iv}.${tag}.${ciphertext.slice(0, -1)}A`));
});
test("follows GitHub pagination and exposes the configured page cap", async () => {
  const original = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response(JSON.stringify([{ n: calls }]), { headers: { "content-type":"application/json", link: calls < 3 ? `<https://api.github.com/page/${calls+1}>; rel="next"` : "" } }); };
  try { const all = await githubRequestAll("/repos/a/b/commits?per_page=100", undefined, 2); assert.equal(all.items.length, 2); assert.equal(all.partial, true); assert.equal(calls, 2); }
  finally { globalThis.fetch = original; }
});
test("classifies rate limits for retry and applies capped exponential backoff", () => {
  assert.equal(isRetryableIngestionError("GitHub API rate limit reached"), true);
  assert.equal(isRetryableIngestionError("Repository not found"), false);
  assert.equal(retryDelaySeconds(1), 30); assert.equal(retryDelaySeconds(4), 240); assert.equal(retryDelaySeconds(20), 1800);
});
test("surfaces GitHub API rate-limit response", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 403, headers: { "x-ratelimit-remaining":"0", "x-ratelimit-reset":"2000000000" } });
  try { await assert.rejects(() => githubRequest("/rate_limit_test"), /rate limit reached/i); }
  finally { globalThis.fetch = original; }
});
test("ingests a public repository without sending an authorization header", async () => {
  const original = globalThis.fetch; const requests=[];
  globalThis.fetch = async (url, options={}) => { requests.push({url:String(url),headers:options.headers??{}}); const path=String(url);
    if(path.endsWith("/repos/acme/public"))return Response.json({id:1,name:"public",full_name:"acme/public",owner:{login:"acme"},description:null,html_url:path,private:false,default_branch:"main",created_at:"",updated_at:"",stargazers_count:0,forks_count:0,open_issues_count:0,language:"TypeScript",license:null});
    if(path.endsWith("/languages"))return Response.json({TypeScript:10});
    if(path.includes("/git/trees/"))return Response.json({tree:[{path:"README",type:"blob",size:7,sha:"readme"}],truncated:false});
    if(path.includes("/contents/README"))return Response.json({content:Buffer.from("hello\n").toString("base64"),encoding:"base64"});
    if(path.includes("/commits?" )||path.includes("/contributors?")||path.includes("/branches?"))return Response.json([]);
    throw new Error(`Unexpected request ${path}`);
  };
  try { const result=await ingestRepository("acme","public");assert.equal(result.metadata.private,false);assert.equal(result.files[0]?.path,"README");assert.equal(result.fileContents[0]?.content,"hello\n");assert.equal(result.partial,false);assert.ok(requests.every((request)=>!Object.keys(request.headers).some((name)=>name.toLowerCase()==="authorization"))); }
  finally { globalThis.fetch=original; }
});
test("sends the authorized token for private repository API requests", async () => {
  const original=globalThis.fetch;let authorization="";
  globalThis.fetch=async(_url,options={})=>{authorization=options.headers?.Authorization??"";return new Response("private repository",{status:404});};
  try { await assert.rejects(()=>ingestRepository("acme","private","ghs_authorized"),/cannot access/i);assert.equal(authorization,"Bearer ghs_authorized"); }
  finally { globalThis.fetch=original; }
});
test("rejects an inaccessible private repository without a GitHub credential", async () => {
  const original=globalThis.fetch;let authorizationSeen=false;
  globalThis.fetch=async(_url,options={})=>{authorizationSeen=Boolean(options.headers?.Authorization);return new Response("Not Found",{status:404});};
  try { await assert.rejects(()=>ingestRepository("acme","private"),/cannot access/i);assert.equal(authorizationSeen,false); }
  finally { globalThis.fetch=original; }
});
test("marks configured large-tree limits as partial and walks truncated trees", async () => {
  const original=globalThis.fetch; const calls=[];const files=Array.from({length:40},(_,index)=>({path:`src/file${index}.ts`,type:"blob",size:2,sha:String(index)}));
  globalThis.fetch=async(url)=>{const path=String(url);calls.push(path);
    if(path.endsWith("/repos/acme/large"))return Response.json({id:2,name:"large",full_name:"acme/large",owner:{login:"acme"},description:null,html_url:path,private:false,default_branch:"main",created_at:"",updated_at:"",stargazers_count:0,forks_count:0,open_issues_count:0,language:"TypeScript",license:null});
    if(path.includes("/languages"))return Response.json({TypeScript:40});
    if(path.endsWith("/commits/main"))return Response.json({commit:{commit:{tree:{sha:"rootsha"}}}});
    if(path.endsWith("/git/trees/main?recursive=1"))return Response.json({tree:[],truncated:true});
    if(path.endsWith("/git/trees/rootsha"))return Response.json({tree:files,truncated:false});
    if(path.includes("/contents/"))return Response.json({content:Buffer.from("ok").toString("base64"),encoding:"base64"});
    if(path.includes("/commits?")||path.includes("/contributors?")||path.includes("/branches?"))return Response.json([]);
    throw new Error(`Unexpected request ${path}`);
  };
  try { const result=await ingestRepository("acme","large",undefined,undefined,{fileLimit:12,sourceLimit:2,pagesLimit:1});assert.equal(result.files.length,12);assert.equal(result.fileContents.length,2);assert.equal(result.partial,true);assert.ok(result.partialReasons.length>0);assert.ok(calls.some((path)=>path.endsWith("/git/trees/rootsha"))); }
  finally { globalThis.fetch=original; }
});
