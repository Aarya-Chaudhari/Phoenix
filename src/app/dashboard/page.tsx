"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Archive,
  Bell,
  BookOpen,
  Boxes,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Code2,
  Download,
  FileCode2,
  Flame,
  GitBranch,
  Hexagon,
  LayoutDashboard,
  Link2,
  MessageSquareText,
  MoreHorizontal,
  Network,
  Play,
  Radio,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  type Edge,
  type Node,
} from "reactflow";
import "reactflow/dist/style.css";

type View =
  | "Overview"
  | "Repository Explorer"
  | "Engineering Archaeologist"
  | "Knowledge Graph"
  | "Departure Simulator"
  | "Successor Mode"
  | "Reports"
  | "Settings";

type ChatMessage = { role: "user" | "assistant"; text: string };
type Notify = (message: string) => void;
type RepositoryData = { metadata: { full_name: string; description: string | null; default_branch: string; stargazers_count: number; forks_count: number; open_issues_count: number; private: boolean; language: string | null; html_url?:string; created_at?:string; updated_at?:string; license?:{name:string}|null }; languages: Record<string, number>; files: Array<{path:string;size?:number}>; commits: Array<{sha:string;message:string;author:string;githubLogin?:string|null;committedAt?:string|null}>; contributors: Array<{login:string;contributions:number;avatar_url?:string;html_url?:string}>; branches?:Array<{name:string;protected:boolean}>; partial?:boolean; partialReasons?:string[]; treeTruncated?:boolean };
function storeRepositoryData(data: RepositoryData) {
  const summary = { metadata:data.metadata,languages:data.languages,files:data.files.map(({path,size})=>({path,size})),commits:data.commits,contributors:data.contributors,branches:data.branches,partial:data.partial,partialReasons:data.partialReasons,treeTruncated:data.treeTruncated };
  try { sessionStorage.setItem("phoenix:repository", JSON.stringify(summary)); } catch { sessionStorage.removeItem("phoenix:repository"); }
}
function getStoredRepositoryData(): RepositoryData | null {
  try { const value=sessionStorage.getItem("phoenix:repository");return value?JSON.parse(value) as RepositoryData:null; } catch { return null; }
}

function downloadTextFile(filename: string, content: string, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const navItems: { label: View; icon: typeof LayoutDashboard }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Repository Explorer", icon: Link2 },
  { label: "Engineering Archaeologist", icon: Archive },
  { label: "Knowledge Graph", icon: Network },
  { label: "Departure Simulator", icon: Users },
  { label: "Successor Mode", icon: Sparkles },
  { label: "Reports", icon: FileCode2 },
  { label: "Settings", icon: Settings },
];

const modules = [
  { name: "auth/session.ts", risk: 92, owner: "Maya Chen", state: "Critical" },
  { name: "payments/checkout.ts", risk: 78, owner: "Alex Kim", state: "High" },
  { name: "api/users.ts", risk: 64, owner: "Maya Chen", state: "Medium" },
  { name: "workers/reconcile.ts", risk: 51, owner: "Jordan Lee", state: "Medium" },
];

const graphNodes: Node[] = [
  { id: "auth", type: "default", position: { x: 320, y: 120 }, data: { label: "Authentication" }, style: { background: "#ec4899", color: "#fff", border: "1px solid #f472b6", borderRadius: 12, width: 145 } },
  { id: "session", position: { x: 110, y: 20 }, data: { label: "Session Service" }, style: { background: "#2a202c", color: "#fafafa", border: "1px solid #714563", borderRadius: 12 } },
  { id: "api", position: { x: 560, y: 20 }, data: { label: "API Gateway" }, style: { background: "#24202d", color: "#fafafa", border: "1px solid #6350a3", borderRadius: 12 } },
  { id: "redis", position: { x: 90, y: 240 }, data: { label: "Redis" }, style: { background: "#18151d", color: "#fbbf24", border: "1px solid #5b4b29", borderRadius: 12 } },
  { id: "postgres", position: { x: 340, y: 260 }, data: { label: "PostgreSQL" }, style: { background: "#18151d", color: "#60a5fa", border: "1px solid #35496a", borderRadius: 12 } },
  { id: "payments", position: { x: 590, y: 230 }, data: { label: "Payments" }, style: { background: "#24202d", color: "#fafafa", border: "1px solid #714563", borderRadius: 12 } },
];

const graphEdges: Edge[] = [
  { id: "e1", source: "auth", target: "session", label: "uses", markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e2", source: "auth", target: "api", label: "protects", markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e3", source: "session", target: "redis", label: "stores", markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e4", source: "auth", target: "postgres", label: "reads", markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e5", source: "api", target: "payments", label: "routes", markerEnd: { type: MarkerType.ArrowClosed } },
];

function Logo() {
  return (
    <div className="logo">
      <div className="logo-mark"><Flame size={18} fill="currentColor" /></div>
      <span>PHOENIX</span>
    </div>
  );
}

function Sidebar({ view, setView, collapsed, setCollapsed, geminiConfigured }: { view: View; setView: (v: View) => void; collapsed: boolean; setCollapsed: (v: boolean) => void; geminiConfigured: boolean | null }) {
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-head">
        <Logo />
        <button className="icon-btn collapse" onClick={() => setCollapsed(!collapsed)} aria-label="Collapse sidebar">
          <ChevronRight size={16} />
        </button>
      </div>
      <nav className="nav-list">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.label} className={`nav-item ${view === item.label ? "active" : ""}`} onClick={() => setView(item.label)} title={collapsed ? item.label : undefined}>
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="sidebar-status">
        <div className="status-row"><div className="mini-avatar">P</div><div className={!collapsed ? "status-copy" : "status-copy hidden"}><strong>Phoenix account</strong><span>Signed in</span></div></div>
        <div className="connection"><Link2 size={12} /><span className={!collapsed ? "" : "hidden"}>GitHub status in Explorer</span></div>
        <div className="connection"><Sparkles size={12} /><span className={!collapsed ? "" : "hidden"}>{geminiConfigured === null ? "Checking Gemini" : geminiConfigured ? "Gemini key configured" : "Gemini key missing"}</span></div>
      </div>
    </aside>
  );
}

function Topbar({ setView, notify }: { setView: (v: View) => void; notify: Notify }) {
  return (
    <header className="topbar">
      <button className="project-select" onClick={() => setView("Repository Explorer")}>
        <div className="project-icon"><Hexagon size={16} /></div>
        <div><span>Repositories</span><small><GitBranch size={11} /> Select a repository</small></div>
        <ChevronDown size={14} />
      </button>
      <div className="topbar-right">
        <div className="analysis-status"><span className="pulse-dot" /> Repository status</div>
        <button className="avatar" onClick={() => setView("Settings")} aria-label="Open settings">⚙</button>
        <button className="secondary-btn" onClick={async()=>{const response=await fetch("/api/auth",{method:"DELETE"});if(response.ok)window.location.href="/auth";else notify("Could not sign out. Try again.");}}>Sign out</button>
      </div>
    </header>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

function PageHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="page-heading">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1></div>
      {action}
    </div>
  );
}

function AwaitingAnalysis({ repository, title, detail }: { repository:RepositoryData;title:string;detail:string }) {
  return <><PageHeading eyebrow="REPOSITORY CONNECTED" title={title}/><Card><div className="card-label">{repository.metadata.full_name}</div><p>{detail}</p><p>Phase 1 fetched {repository.files.length} relevant file paths, {repository.commits.length} commits and {repository.contributors.length} contributors. This view does not invent architecture or risk results.</p><p>{repository.partial?`Crawl is partial: ${repository.partialReasons?.join(" ")??"Configured limits were reached."}`:"No crawl truncation was reported."}</p></Card></>;
}

function Overview({ setView, notify, repository }: { setView: (v: View) => void; notify: Notify; repository:RepositoryData|null }) {
  if(repository)return <><PageHeading eyebrow="LIVE REPOSITORY" title={repository.metadata.full_name} action={<button className="primary-btn" onClick={()=>setView("Repository Explorer")}>Open repository <ChevronRight size={14}/></button>}/><div className="demo-banner"><Radio size={14}/><strong>REPOSITORY DATA</strong><span>{repository.partial?"Crawl is partial; limits and reasons are shown in Reports.":"Metadata, file paths, commit history and contributors loaded from GitHub."}</span></div><div className="overview-grid live-overview-grid"><Card><div className="card-label">REPOSITORY</div><h3>{repository.metadata.description||repository.metadata.full_name}</h3><p>{repository.metadata.private?"Private":"Public"} · default branch {repository.metadata.default_branch}</p><div className="detail-stat"><span>Stars</span><strong>{repository.metadata.stargazers_count}</strong></div><div className="detail-stat"><span>Forks</span><strong>{repository.metadata.forks_count}</strong></div><div className="detail-stat"><span>Open issues</span><strong>{repository.metadata.open_issues_count}</strong></div></Card><Card><div className="card-label">DETECTED LANGUAGES</div>{Object.entries(repository.languages).map(([language,bytes])=><div className="detail-stat" key={language}><span>{language}</span><strong>{bytes.toLocaleString()} bytes</strong></div>)}</Card><Card><div className="card-label">CRAWL RESULTS</div><div className="detail-stat"><span>Relevant paths</span><strong>{repository.files.length}</strong></div><div className="detail-stat"><span>Commits fetched</span><strong>{repository.commits.length}</strong></div><div className="detail-stat"><span>Contributors fetched</span><strong>{repository.contributors.length}</strong></div>{repository.partial&&<p>Partial crawl. See Reports.</p>}</Card><Card><div className="card-label">FUTURE ANALYSIS</div><p>Architecture relationships, maintenance risks, and continuity scores are awaiting evidence analysis. No scores are inferred from metadata alone.</p><button className="primary-btn" onClick={()=>setView("Reports")}>Generate repository report</button></Card></div></>;
  const distribution = [
    { name: "Maya", value: 38 },
    { name: "Alex", value: 27 },
    { name: "Jordan", value: 21 },
    { name: "Sam", value: 14 },
  ];
  return (
    <>
      <PageHeading eyebrow="MONDAY, DECEMBER 1" title="Good morning, Alex." action={
        <button className="primary-btn" onClick={() => setView("Engineering Archaeologist")}><RefreshCw size={15} /> Run analysis</button>
      } />
      <div className="demo-banner"><Radio size={14} /><strong>DEMO MODE</strong><span>Sample repository data · Gemini powers Successor Mode</span></div>
      <div className="overview-grid">
        <Card className="continuity-card">
          <div className="card-label">CONTINUITY INDEX <CircleHelp size={13} /></div>
          <div className="continuity-body"><div className="score-ring"><div><strong>68</strong><span>/100</span></div></div><div className="score-copy"><span className="risk-badge amber">Moderate risk</span><p>Transferability is workable, but concentrated ownership could cause disruption.</p></div></div>
          <div className="dimension-row"><span>Architecture</span><div><i style={{ width: "74%" }} /></div><strong>74</strong></div>
          <div className="dimension-row"><span>Documentation</span><div><i style={{ width: "61%" }} /></div><strong>61</strong></div>
          <div className="dimension-row"><span>Test coverage</span><div><i style={{ width: "82%" }} /></div><strong>82</strong></div>
        </Card>
        <Card className="graph-preview">
          <div className="card-head"><div><div className="card-label">KNOWLEDGE GRAPH</div><h3>Architecture map</h3></div><button className="text-btn" onClick={() => setView("Knowledge Graph")}>Open graph <ChevronRight size={14} /></button></div>
          <div className="mini-flow">
            <ReactFlow nodes={graphNodes.slice(0, 5)} edges={graphEdges.slice(0, 4)} fitView nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} proOptions={{ hideAttribution: true }}>
              <Background color="#2a2930" gap={18} size={1} />
            </ReactFlow>
          </div>
        </Card>
        <Card className="risk-card">
          <div className="card-head"><div><div className="card-label">CRITICAL RISKS</div><h3>Modules at risk</h3></div><button className="icon-btn" onClick={() => notify("Risk details are shown in the Departure Simulator.")} aria-label="About critical risks"><MoreHorizontal size={16} /></button></div>
          <div className="risk-list">
            {modules.map((module, i) => (
              <button className="risk-row" key={module.name} onClick={() => setView("Departure Simulator")}><span className={`risk-number ${i === 0 ? "hot" : ""}`}>{i + 1}</span><div className="risk-main"><strong>{module.name}</strong><span>{module.owner} · {module.state}</span></div><div className="risk-score">{module.risk}</div></button>
            ))}
          </div>
        </Card>
        <Card className="decision-card">
          <div className="card-head"><div><div className="card-label">RECENT DECISIONS</div><h3>Engineering memory</h3></div><button className="text-btn" onClick={() => setView("Engineering Archaeologist")}>View all <ChevronRight size={14} /></button></div>
          <div className="decision"><div className="decision-icon pink"><GitBranch size={15} /></div><div><strong>Use Redis for session state</strong><p>Inferred from 12 source references · 86% confidence</p></div><span>12h ago</span></div>
          <div className="decision"><div className="decision-icon violet"><Boxes size={15} /></div><div><strong>Split billing worker into queue</strong><p>Documented in PR #184 · Verified</p></div><span>3d ago</span></div>
          <div className="decision"><div className="decision-icon blue"><ShieldCheck size={15} /></div><div><strong>Keep API keys server-side</strong><p>Inferred from source and deployment config</p></div><span>8d ago</span></div>
        </Card>
        <Card className="gaps-card">
          <div className="card-head"><div><div className="card-label">KNOWLEDGE GAPS</div><h3>Unresolved evidence</h3></div><span className="count-pill">7 open</span></div>
          <div className="gap-grid">
            <div><FileCode2 size={16} /><strong>3</strong><span>Undocumented modules</span></div>
            <div><GitBranch size={16} /><strong>2</strong><span>Missing deployment steps</span></div>
            <div><BookOpen size={16} /><strong>2</strong><span>Outdated docs</span></div>
          </div>
        </Card>
        <Card className="contrib-card">
          <div className="card-head"><div><div className="card-label">CONTRIBUTION</div><h3>Ownership distribution</h3></div><span className="trend">4 developers</span></div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution} layout="vertical" margin={{ left: -20, right: 10 }}>
                <CartesianGrid stroke="#27262d" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" stroke="#71717a" tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,.03)" }} contentStyle={{ background: "#1b1821", border: "1px solid rgba(255,255,255,.08)", borderRadius: 10 }} />
                <Bar dataKey="value" fill="#ec4899" radius={[0, 5, 5, 0]} barSize={8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  );
}

function Archaeologist({ notify, repository }: { notify: Notify; repository:RepositoryData|null }) {
  const [running, setRunning] = useState(false);
  if(repository)return <AwaitingAnalysis repository={repository} title="Engineering archaeology" detail="Git history is available in Repository Explorer; reconstructing decisions from commits is not implemented yet."/>;
  const stages = [
    ["Connecting to GitHub", "completed", "Repository connected"],
    ["Fetching repository metadata", "completed", "126 API requests"],
    ["Mapping project structure", "completed", "184 files indexed"],
    ["Investigating Git history", "completed", "342 commits"],
    ["Identifying architectural decisions", "completed", "8 decisions"],
    ["Calculating continuity metrics", "completed", "68 / 100"],
  ];
  return (
    <>
      <PageHeading eyebrow="ENGINEERING ARCHAEOLOGIST" title="Investigate engineering history" action={<button className="primary-btn" onClick={() => { setRunning(!running); notify(running ? "Demo investigation stopped." : "Demo investigation started with sample data."); }}><Play size={15} /> {running ? "Stop run" : "Start investigation"}</button>} />
      <div className="two-col">
        <Card className="timeline-card"><div className="card-head"><div><div className="card-label">LATEST INVESTIGATION</div><h3>Processing timeline</h3></div><span className="success-badge"><span /> Complete</span></div>
          <div className="timeline">{stages.map(([name, status, detail], i) => <div className="timeline-row" key={name}><div className={`timeline-marker ${running && i === stages.length - 1 ? "active" : ""}`}>{running && i === stages.length - 1 ? <RefreshCw size={13} /> : <ShieldCheck size={13} />}</div><div><strong>{name}</strong><span>{detail}</span></div><time>{["10:42:01","10:42:03","10:42:08","10:42:16","10:42:24","10:42:31"][i]}</time></div>)}</div>
        </Card>
        <div className="stack">
          <Card className="metric-card"><div className="card-label">STRUCTURE DISCOVERED</div><div className="big-metric">184 <span>files</span></div><div className="metric-grid"><div><strong>12</strong><span>Modules</span></div><div><strong>38</strong><span>Dependencies</span></div><div><strong>7</strong><span>Entry points</span></div></div></Card>
          <Card><div className="card-head"><div><div className="card-label">DECISIONS RECONSTRUCTED</div><h3>Recent evidence</h3></div></div><div className="evidence-row"><span>1</span><div><strong>Redis session store</strong><p>INFERENCE · 86% confidence</p></div></div><div className="evidence-row"><span>2</span><div><strong>Queue-based reconciliation</strong><p>VERIFIED · PR #184</p></div></div></Card>
        </div>
      </div>
    </>
  );
}

function KnowledgeGraph({ notify, repository }: { notify: Notify; repository:RepositoryData|null }) {
  const [search, setSearch] = useState("");
  const [hideInfrastructure, setHideInfrastructure] = useState(false);
  const [criticalPaths, setCriticalPaths] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState("auth");
  const visibleNodes = useMemo(() => graphNodes.filter((node) => (
    (!search || node.data.label.toLowerCase().includes(search.toLowerCase())) &&
    (!hideInfrastructure || !["redis", "postgres"].includes(node.id)) &&
    (!criticalPaths || ["auth", "api", "payments"].includes(node.id))
  )), [search, hideInfrastructure, criticalPaths]);
  const visibleNodeIds = new Set(visibleNodes.map((node) => node.id));
  const visibleEdges = graphEdges.filter((edge) => (
    visibleNodeIds.has(edge.source) &&
    visibleNodeIds.has(edge.target) &&
    (!criticalPaths || ["e2", "e5"].includes(edge.id))
  ));
  const selectedNode = graphNodes.find((node) => node.id === selectedNodeId) ?? graphNodes[0];
  const exportGraph = () => {
    downloadTextFile(
      "phoenix-knowledge-graph.json",
      JSON.stringify({ nodes: visibleNodes, edges: visibleEdges }, null, 2),
      "application/json",
    );
    notify("Filtered graph exported as JSON.");
  };
  if(repository)return <AwaitingAnalysis repository={repository} title="Knowledge graph" detail="The crawler has file paths and technology signals. Import relationships and architecture edges have not been analyzed yet."/>;
  return (
    <>
      <PageHeading eyebrow="ENGINEERING KNOWLEDGE GRAPH" title="Explore architecture relationships" action={<button className="secondary-btn" onClick={exportGraph}><Download size={15} /> Export graph</button>} />
      <Card className="graph-workspace">
        <div className="graph-toolbar"><div className="search-box"><Search size={14} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search nodes" /></div><button className={`filter-btn ${hideInfrastructure ? "selected" : ""}`} onClick={() => setHideInfrastructure(!hideInfrastructure)} aria-pressed={hideInfrastructure}><Boxes size={14} /> {hideInfrastructure ? "Show infrastructure" : "Hide infrastructure"} <ChevronDown size={13} /></button><button className={`filter-btn ${criticalPaths ? "selected" : ""}`} onClick={() => setCriticalPaths(!criticalPaths)} aria-pressed={criticalPaths}><Zap size={14} /> Critical paths</button></div>
        <div className="graph-canvas">
          <ReactFlow nodes={visibleNodes} edges={visibleEdges} fitView onNodeClick={(_, node) => setSelectedNodeId(node.id)} proOptions={{ hideAttribution: true }}>
            <Background color="#29272f" gap={22} size={1} />
            <Controls />
            <MiniMap nodeColor={(node) => String(node.style?.border).includes("ec4899") ? "#ec4899" : "#3f3d46"} maskColor="rgba(8,8,11,.75)" />
          </ReactFlow>
        </div>
        <aside className="graph-detail"><div className="detail-type">ARCHITECTURE NODE</div><h3>{selectedNode.data.label}</h3><p>{selectedNode.id === "auth" ? "Central service for login, session validation, and route protection." : `Sample architecture node: ${selectedNode.data.label}.`}</p><div className="detail-stat"><span>Contributors</span><strong>{selectedNode.id === "auth" ? "3" : "—"}</strong></div><div className="detail-stat"><span>Risk score</span><strong className="pink-text">{selectedNode.id === "auth" ? "92" : "—"}</strong></div><div className="detail-stat"><span>Connected nodes</span><strong>{visibleEdges.filter((edge) => edge.source === selectedNode.id || edge.target === selectedNode.id).length}</strong></div><button className="primary-btn wide" onClick={() => notify(`Evidence for ${selectedNode.data.label} is sample data; connect a repository to inspect live files.`)}>Open evidence <ChevronRight size={14} /></button></aside>
      </Card>
    </>
  );
}

function Departure({ notify, repository }: { notify: Notify; repository:RepositoryData|null }) {
  const [developer, setDeveloper] = useState("Maya Chen");
  const [scope, setScope] = useState("Entire repository");
  const [simulationRun, setSimulationRun] = useState(false);
  if(repository)return <AwaitingAnalysis repository={repository} title="Departure simulator" detail="Contributor counts are available, but ownership risk and departure impact are not calculated from this repository."/>;
  return (
    <>
      <PageHeading eyebrow="DEVELOPER DEPARTURE SIMULATOR" title="What happens if a key developer leaves?" action={<button className="primary-btn" onClick={() => { setSimulationRun(true); notify("Sample departure simulation complete. The displayed assessment uses demo data."); }}><Play size={15} /> Run simulation</button>} />
      <div className="departure-controls"><label>Developer<select value={developer} onChange={(e) => { setDeveloper(e.target.value); setSimulationRun(false); }}><option>Maya Chen</option><option>Alex Kim</option><option>Jordan Lee</option></select></label><label>Scope<select value={scope} onChange={(e) => { setScope(e.target.value); setSimulationRun(false); }}><option>Entire repository</option><option>Authentication module</option><option>Payment module</option></select></label></div>
      {simulationRun && <p className="simulation-notice" role="status">Sample assessment for {developer} · {scope}. These results are illustrative, not calculated from a live repository.</p>}
      <div className="departure-grid">
        <Card className="continuity-card"><div className="card-label">CONTINUITY INDEX</div><div className="continuity-body"><div className="score-ring"><div><strong>68</strong><span>/100</span></div></div><div className="score-copy"><span className="risk-badge amber">Moderate risk</span><p>Observable evidence suggests concentrated but recoverable knowledge.</p></div></div></Card>
        <Card><div className="card-head"><div><div className="card-label">DIMENSION BREAKDOWN</div><h3>Readiness by area</h3></div></div>{[["Architecture understanding",74],["Documentation",61],["Test coverage",82],["Deployment",66],["Knowledge distribution",58]].map(([label,value]) => <div className="departure-bar" key={String(label)}><div><span>{label}</span><strong>{value}</strong></div><div><i style={{width:`${value}%`}} /></div></div>)}</Card>
        <Card className="departure-actions"><div className="card-label">RECOMMENDED HANDOVER</div><div className="action-row"><span>1</span><div><strong>Document authentication invariants</strong><p>Capture session expiry and refresh behavior.</p></div></div><div className="action-row"><span>2</span><div><strong>Schedule payment-worker walkthrough</strong><p>Owner: Alex Kim · Review in 5 days</p></div></div><div className="action-row"><span>3</span><div><strong>Record deployment rollback steps</strong><p>Missing evidence for 2 production stages.</p></div></div></Card>
      </div>
    </>
  );
}

function Successor({ geminiConfigured, notify, repository }: { geminiConfigured: boolean | null; notify: Notify; repository:RepositoryData|null }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", text: "Ask me a question and Gemini will respond. This demo uses sample repository data, not a live repository connection." }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [testStarted, setTestStarted] = useState(false);
  if(repository)return <AwaitingAnalysis repository={repository} title="Successor mode" detail="The current chat is not grounded in the selected repository yet. Repository-aware assistant answers are awaiting a later analysis phase."/>;
  const ask = async () => {
    const prompt = question.trim();
    if (!prompt || loading) return;
    const lastMessage = messages[messages.length - 1];
    const nextMessages = lastMessage?.role === "user" && lastMessage.text === prompt
      ? messages
      : [...messages, { role: "user" as const, text: prompt }];
    setMessages(nextMessages);
    setQuestion("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const result: { text?: string; error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "Gemini request failed.");
      if (typeof result.text !== "string") throw new Error("Gemini returned an empty response.");
      setMessages((current) => [...current, { role: "assistant", text: result.text! }]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not reach Gemini.");
      setQuestion(prompt);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <PageHeading eyebrow="SUCCESSOR MODE" title="Understand and maintain unfamiliar code" action={<button className="secondary-btn" onClick={() => notify("Your 3-day learning path is shown in the onboarding panel.")}><BookOpen size={15} /> Guided onboarding</button>} />
      <div className="successor-grid">
        <Card className="chat-card"><div className="chat-head"><div className="ai-orb"><Sparkles size={16} /></div><div><strong>Phoenix Assistant</strong><span><span className={geminiConfigured ? "online-dot" : ""} /> {geminiConfigured ? "Gemini API key configured · sample repository data" : "Gemini API key required"}</span></div></div><div className="messages">{messages.map((m,i) => <div className={`message ${m.role}`} key={i}>{m.text}</div>)}{loading && <div className="message assistant">Gemini is thinking…</div>}</div><div className="chat-suggestions"><button onClick={() => setQuestion("How does authentication work?")}>How does authentication work?</button><button onClick={() => setQuestion("What is the most risky module?")}>What is the most risky module?</button></div>{error && <div className="chat-error" role="alert">{error}</div>}<div className="chat-input"><input value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void ask(); } }} placeholder="Ask about the repository..." disabled={loading} /><button onClick={() => void ask()} disabled={loading || !question.trim()} aria-label="Send message"><ChevronRight size={16} /></button></div></Card>
        <Card className="roadmap-card"><div className="card-label">PERSONALIZED ONBOARDING</div><h3>Your 3-day learning path</h3><div className="roadmap-day"><span>01</span><div><strong>Understand the system</strong><p>Project structure · Entry points · Data flow</p></div><div className="progress-ring">75%</div></div><div className="roadmap-day"><span>02</span><div><strong>Trace critical workflows</strong><p>Authentication · Payments · Workers</p></div><div className="progress-ring">20%</div></div><div className="roadmap-day"><span>03</span><div><strong>Complete a maintenance task</strong><p>Readiness test · Run tests · Submit evidence</p></div><div className="progress-ring">0%</div></div><button className="primary-btn wide" onClick={() => { setTestStarted(true); notify("Successor readiness test started using sample data."); }}>{testStarted ? "Test started" : "Start successor test"}</button></Card>
      </div>
    </>
  );
}

function Reports({ notify, repository }: { notify: Notify; repository:RepositoryData|null }) {
  if(repository){const report=`# Repository report: ${repository.metadata.full_name}\n\n${repository.metadata.description??"No description supplied."}\n\n- URL: ${repository.metadata.html_url??"GitHub repository"}\n- Visibility: ${repository.metadata.private?"Private":"Public"}\n- Default branch: ${repository.metadata.default_branch}\n- Stars: ${repository.metadata.stargazers_count}\n- Forks: ${repository.metadata.forks_count}\n- Open issues: ${repository.metadata.open_issues_count}\n- Primary language: ${repository.metadata.language??"Not reported"}\n\n## Languages\n${Object.entries(repository.languages).map(([name,bytes])=>`- ${name}: ${bytes.toLocaleString()} bytes`).join("\n")||"No language data returned."}\n\n## Repository structure\n${repository.files.map(file=>`- ${file.path} (${file.size??"unknown"} bytes)`).join("\n")||"No relevant source files returned."}\n\n## Recent commits\n${repository.commits.map(commit=>`- ${commit.sha.slice(0,7)} ${commit.message.split("\n")[0]} — ${commit.author}${commit.committedAt?` (${commit.committedAt})`:""}`).join("\n")||"No commit data returned."}\n\n## Contributors\n${repository.contributors.map(person=>`- ${person.login}: ${person.contributions} contributions`).join("\n")||"No contributor data returned."}\n\n## Crawl coverage\n${repository.partial?`Partial results. ${repository.partialReasons?.join(" ")??"Some repository data exceeded crawl limits."}`:"No crawl truncation was reported."}\n\nArchitecture relationships and risk scores are not part of this report because those analysis phases are not implemented.`;return <><PageHeading eyebrow="REPOSITORY REPORT" title={repository.metadata.full_name} action={<button className="primary-btn" onClick={()=>{downloadTextFile(`${repository.metadata.full_name.replace(/[^a-z0-9]+/gi,"-")}-report.md`,report,"text/markdown");notify("Repository report downloaded.");}}><Download size={15}/> Download Markdown</button>}/><Card><div className="card-label">REPORT CONTENT</div><p>This report is built from the selected repository’s GitHub metadata, crawl results, commits and contributors.</p><p>{repository.files.length} paths · {repository.commits.length} commits · {repository.contributors.length} contributors · {Object.keys(repository.languages).join(", ")||"language details unavailable"}</p>{repository.partial&&<p>Partial crawl: {repository.partialReasons?.join(" ")}</p>}<button className="secondary-btn" onClick={()=>window.print()}>Print report</button></Card></>;}
  const reports = [
    ["Repository architecture", "Updated 12 min ago", "PDF, JSON, Markdown"],
    ["Engineering archaeology", "Updated 12 min ago", "PDF, JSON, Markdown"],
    ["Developer departure assessment", "Updated 12 min ago", "PDF, JSON"],
    ["Continuity and successor readiness", "Updated 3 days ago", "PDF, Markdown"],
  ];
  return (
    <>
      <PageHeading eyebrow="REPORTS" title="Evidence and generated assessments" action={<button className="primary-btn" onClick={() => window.print()}><FileCode2 size={15} /> Generate report</button>} />
      <Card><div className="report-list">{reports.map(([name,date,formats]) => <div className="report-row" key={name}><div className="report-icon"><FileCode2 size={17} /></div><div><strong>{name}</strong><span>{date}</span></div><div className="report-formats">{formats}</div><button className="icon-btn" onClick={() => { downloadTextFile(`${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`, `# ${name}\n\n${date}\n\nThis report contains illustrative Phoenix demo data. Connect a live repository to generate an evidence-based report.\n`); notify(`${name} report downloaded as Markdown.`); }} aria-label={`Download ${name}`}><Download size={15} /></button></div>)}</div></Card>
    </>
  );
}

function RepositoryExplorer({ notify, onRepositoryData }: { notify: Notify; onRepositoryData:(data:RepositoryData)=>void }) {
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [repositoryResult, setRepositoryResult] = useState<{ data?: RepositoryData; error?: string; warning?:string } | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [ingestionJob, setIngestionJob] = useState<{id:string;status:string;stage:string;progress:number;details?:Record<string,unknown>;error?:string;attempts?:number;max_attempts?:number}|null>(null);
  const [jobAccessToken, setJobAccessToken] = useState("");
  const [savedRepositories, setSavedRepositories] = useState<Array<{id:string;full_name:string;url:string;is_private:boolean;default_branch:string}>>([]);
  const [accessibleRepositories, setAccessibleRepositories] = useState<Array<{id:number;full_name:string;html_url:string;private:boolean;default_branch:string}>>([]);
  const [githubRepoListPartial, setGithubRepoListPartial] = useState(false);
  const [githubLogin, setGithubLogin] = useState("");
  const loadJob = useCallback(async (id:string, token:string) => { const response=await fetch(`/api/repositories/jobs/${id}`,{headers:token?{"x-ingestion-token":token}:{}});if(!response.ok)return;const body=await response.json();const job=body.job as typeof ingestionJob;if(!job)return;setIngestionJob(job);if(job.status==="completed"&&job.details?.metadata){const data=job.details as unknown as RepositoryData;setRepositoryResult({data});storeRepositoryData(data);onRepositoryData(data);sessionStorage.removeItem("phoenix:job");sessionStorage.removeItem("phoenix:job-token");} },[onRepositoryData]);
  useEffect(() => { let active=true; async function bootstrap(){const stored=getStoredRepositoryData();if(stored)setRepositoryResult({data:stored});const [repositories,github]=await Promise.all([fetch("/api/repositories").then(r=>r.ok?r.json():null).catch(()=>null),fetch("/api/github/repositories").then(r=>r.ok?r.json():null).catch(()=>null)]);if(!active)return;if(repositories?.repositories)setSavedRepositories(repositories.repositories);if(github?.login)setGithubLogin(github.login);if(github?.repositories)setAccessibleRepositories(github.repositories);setGithubRepoListPartial(github?.partial===true);const savedId=sessionStorage.getItem("phoenix:job");const savedToken=sessionStorage.getItem("phoenix:job-token")??"";if(savedId){setJobAccessToken(savedToken);await loadJob(savedId,savedToken);}else{const jobs=await fetch("/api/repositories/jobs").then(r=>r.ok?r.json():null).catch(()=>null);const latest=jobs?.jobs?.find((item:{status:string})=>item.status==="pending"||item.status==="processing"||item.status==="failed");if(active&&latest){sessionStorage.setItem("phoenix:job",latest.id);setIngestionJob(latest);}}}void bootstrap();return()=>{active=false;};},[loadJob]);
  const activeJobId=ingestionJob&&(ingestionJob.status==="pending"||ingestionJob.status==="processing")?ingestionJob.id:null;
  useEffect(()=>{if(!activeJobId)return;const timer=window.setInterval(()=>void loadJob(activeJobId,jobAccessToken),1500);return()=>window.clearInterval(timer);},[activeJobId,jobAccessToken,loadJob]);
  const ingest = async (event: React.FormEvent) => {
    event.preventDefault(); setIngesting(true); setRepositoryResult(null);
    try { const response = await fetch("/api/repositories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: repositoryUrl }) }); const data = await response.json(); if(!response.ok)throw new Error(data.error??"Could not queue ingestion.");if(data.prototypeMode&&data.data){setRepositoryResult({data:data.data,warning:data.warning});storeRepositoryData(data.data);onRepositoryData(data.data);setIngestionJob(null);notify(`Crawled ${data.data.metadata.full_name}. Reports now use its repository data.`);return;}setJobAccessToken(data.accessToken??"");setIngestionJob({...data.job,details:{}});sessionStorage.setItem("phoenix:job",data.job.id);if(data.accessToken)sessionStorage.setItem("phoenix:job-token",data.accessToken);notify(data.deduplicated?"An ingestion for this repository is already running.":"Repository ingestion queued."); }
    catch (error) { setRepositoryResult({ error: error instanceof Error?error.message:"Could not reach Phoenix. Try again." }); } finally { setIngesting(false); }
  };
  const retryJob=async()=>{if(!ingestionJob)return;const response=await fetch(`/api/repositories/jobs/${ingestionJob.id}`,{method:"POST",headers:jobAccessToken?{"x-ingestion-token":jobAccessToken}:{}});const body=await response.json();if(!response.ok){notify(body.error??"Retry could not be queued.");return;}setRepositoryResult(null);setIngestionJob(body.job);notify("Ingestion retry queued.");};
  return (
    <>
      <PageHeading eyebrow="REPOSITORY EXPLORER" title={repositoryResult?.data?.metadata.full_name ?? "Add a repository"} action={githubLogin ? <button className="secondary-btn" onClick={async()=>{const r=await fetch("/api/github/connect",{method:"DELETE"});if(r.ok){setGithubLogin("");notify("GitHub disconnected.");}else notify((await r.json()).error);}}>Disconnect @{githubLogin}</button> : <a className="primary-btn" href="/api/github/connect"><Link2 size={15}/> Connect GitHub</a>} />
      {savedRepositories.length > 0 && <Card><div className="card-label">YOUR SAVED REPOSITORIES</div>{savedRepositories.map(item=><button key={item.id} onClick={()=>{setRepositoryUrl(item.url);}} style={{display:"block",padding:8,color:"#e9d5ff",background:"transparent",border:0,cursor:"pointer"}}>{item.full_name} · {item.is_private?"Private":"Public"} · {item.default_branch}</button>)}</Card>}
      {accessibleRepositories.length > 0 && <Card><div className="card-label">GITHUB REPOSITORIES · @{githubLogin}</div>{githubRepoListPartial&&<p>Showing the first configured pages. Some repositories may not be listed.</p>}{accessibleRepositories.map(item=><button key={item.id} onClick={()=>setRepositoryUrl(item.html_url)} style={{display:"block",padding:8,color:"#e9d5ff",background:"transparent",border:0,cursor:"pointer"}}>{item.full_name} · {item.private?"Private":"Public"} · {item.default_branch}</button>)}</Card>}
      <Card><div className="card-label">ANALYZE A GITHUB REPOSITORY</div><form className="repository-submit" onSubmit={ingest} style={{display:"flex",gap:10,marginTop:12}}><input className="repository-url-input" aria-label="GitHub repository URL" type="url" required placeholder="https://github.com/owner/repository" value={repositoryUrl} onChange={e=>setRepositoryUrl(e.target.value)} style={{flex:1,minWidth:0,padding:"11px 14px",borderRadius:8,border:"1px solid #453a4d",background:"#151119",color:"white"}}/><button className="primary-btn" disabled={ingesting}>{ingesting ? "Fetching repository…" : "Analyze"}</button></form>{ingesting&&<p role="status">Reading repository metadata, crawling file paths, fetching source/config files and retrieving Git history…</p>}{repositoryResult?.error && <p role="alert" style={{color:"#fda4af"}}>{repositoryResult.error}</p>}{repositoryResult?.warning&&<p>{repositoryResult.warning}</p>}{repositoryResult?.data && <div style={{marginTop:16}}><strong>{repositoryResult.data.metadata.full_name}</strong><p>{repositoryResult.data.metadata.description || "No description"} · {repositoryResult.data.metadata.private ? "Private" : "Public"} · {repositoryResult.data.metadata.default_branch}</p><p>{repositoryResult.data.files.length} source/config files indexed · {repositoryResult.data.commits.length} recent commits · {repositoryResult.data.contributors.length} contributors</p><p>Languages: {Object.keys(repositoryResult.data.languages).join(", ") || "Not detected"}</p><details><summary>Repository file paths</summary>{repositoryResult.data.files.slice(0,50).map(file=><div key={file.path}>{file.path} · {file.size ?? "?"} bytes</div>)}</details></div>}</Card>
      {ingestionJob && <Card><div className="card-label">INGESTION JOB · {ingestionJob.status.toUpperCase()}</div><p>{ingestionJob.stage.replaceAll("_", " ")} · {ingestionJob.progress}%</p><progress max={100} value={ingestionJob.progress} style={{width:"100%"}}/>{ingestionJob.error && <p role="alert" style={{color:"#fda4af"}}>{ingestionJob.error}</p>}{ingestionJob.details?.partial === true && <p>Partial result: {(ingestionJob.details.partialReasons as string[] | undefined)?.join(" ")}</p>}{ingestionJob.status === "failed" && <button className="primary-btn" onClick={()=>void retryJob()}>Retry ingestion</button>}</Card>}
      {repositoryResult?.data && <Card className="repo-card"><div className="repo-head"><div className="repo-icon"><Link2 size={20} /></div><div><h3>{repositoryResult.data.metadata.full_name}</h3><p>{repositoryResult.data.metadata.description ?? "No description"}</p></div><span className="success-badge"><span /> {repositoryResult.data.metadata.private ? "Private" : "Public"}</span></div><div className="repo-stats"><div><span>Primary language</span><strong>{repositoryResult.data.metadata.language ?? "Unknown"}</strong></div><div><span>Branch</span><strong>{repositoryResult.data.metadata.default_branch}</strong></div><div><span>Stars</span><strong>{repositoryResult.data.metadata.stargazers_count}</strong></div><div><span>Contributors</span><strong>{repositoryResult.data.contributors.length}</strong></div><div><span>Open issues</span><strong>{repositoryResult.data.metadata.open_issues_count}</strong></div></div><p>{repositoryResult.data.metadata.forks_count} forks · {Object.keys(repositoryResult.data.languages).join(", ") || "Languages unavailable"}</p></Card>}
      {repositoryResult?.data && <div className="explorer-grid"><Card><div className="card-label">REPOSITORY FILES ({repositoryResult.data.files.length})</div><div className="file-tree">{repositoryResult.data.files.slice(0,100).map(file=><div key={file.path}><Code2 size={13}/> {file.path} <span>{file.size ?? 0} bytes</span></div>)}</div></Card><Card><div className="card-label">RECENT COMMITS</div>{repositoryResult.data.commits.slice(0,15).map(commit=><div className="activity-row" key={commit.sha}><GitBranch size={14}/><div><strong>{commit.message.split("\n")[0]}</strong><span>{commit.author} · {commit.sha.slice(0,7)}</span></div></div>)}<div className="card-label">CONTRIBUTORS</div>{repositoryResult.data.contributors.slice(0,15).map(user=><div className="activity-row" key={user.login}><Users size={14}/><div><strong>{user.login}</strong><span>{user.contributions} contributions</span></div></div>)}</Card></div>}
    </>
  );
}

function SettingsView({ geminiConfigured, notify }: { geminiConfigured: boolean | null; notify: Notify }) {
  const [includePullRequests, setIncludePullRequests] = useState(true);
  const [storeExcerpts, setStoreExcerpts] = useState(true);
  return (
    <>
      <PageHeading eyebrow="SETTINGS" title="Connections and project configuration" />
      <div className="settings-grid"><Card><div className="card-label">INTEGRATIONS</div><div className="setting-row"><Link2 size={18} /><div><strong>GitHub</strong><span>Sample connection · not synced</span></div><button className="secondary-btn" onClick={() => notify("GitHub OAuth and repository sync are not configured in this demo.")}>Manage</button></div><div className="setting-row"><Sparkles size={18} /><div><strong>Gemini</strong><span>{geminiConfigured === null ? "Checking configuration…" : geminiConfigured ? "API key configured" : "API key not configured"}</span></div><a className="secondary-btn" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">Get API key</a></div><p className="setting-help">Add it to <code>.env.local</code> in the project root as <code>GEMINI_API_KEY=your_key</code>, then restart the app. Keep this key server-side. Chat messages are sent to Google Gemini.</p></Card><Card><div className="card-label">ANALYSIS</div><div className="setting-toggle"><div><strong>Include pull request history</strong><span>Use PR discussion and review evidence</span></div><button className={`toggle ${includePullRequests ? "on" : ""}`} onClick={() => setIncludePullRequests(!includePullRequests)} aria-pressed={includePullRequests} aria-label="Toggle pull request history"><i /></button></div><div className="setting-toggle"><div><strong>Store source excerpts</strong><span>Persist concise evidence snippets</span></div><button className={`toggle ${storeExcerpts ? "on" : ""}`} onClick={() => setStoreExcerpts(!storeExcerpts)} aria-pressed={storeExcerpts} aria-label="Toggle source excerpts"><i /></button></div></Card></div>
    </>
  );
}

export default function Dashboard() {
  const [view, setView] = useState<View>("Overview");
  const [activeRepository,setActiveRepository]=useState<RepositoryData|null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [notice, setNotice] = useState("");

  const notify: Notify = (message) => setNotice(message);
  useEffect(()=>{const timer=window.setTimeout(()=>setActiveRepository(getStoredRepositoryData()),0);return()=>window.clearTimeout(timer);},[]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    let active = true;
    fetch("/api/gemini")
      .then((response) => {
        if (!response.ok) throw new Error("Could not check Gemini configuration.");
        return response.json();
      })
      .then((result: { configured?: boolean }) => {
        if (active) setGeminiConfigured(result.configured === true);
      })
      .catch(() => {
        if (active) setGeminiConfigured(null);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="app-shell">
      <Sidebar view={view} setView={setView} collapsed={collapsed} setCollapsed={setCollapsed} geminiConfigured={geminiConfigured} />
      <div className="main-shell">
        <Topbar setView={setView} notify={notify} />
        <main className="workspace">
          {view === "Overview" && <Overview setView={setView} notify={notify} repository={activeRepository} />}
          {view === "Repository Explorer" && <RepositoryExplorer notify={notify} onRepositoryData={setActiveRepository} />}
          {view === "Engineering Archaeologist" && <Archaeologist notify={notify} repository={activeRepository} />}
          {view === "Knowledge Graph" && <KnowledgeGraph notify={notify} repository={activeRepository} />}
          {view === "Departure Simulator" && <Departure notify={notify} repository={activeRepository} />}
          {view === "Successor Mode" && <Successor geminiConfigured={geminiConfigured} notify={notify} repository={activeRepository} />}
          {view === "Reports" && <Reports notify={notify} repository={activeRepository} />}
          {view === "Settings" && <SettingsView geminiConfigured={geminiConfigured} notify={notify} />}
        </main>
      </div>
      {notice && <div className="app-toast" role="status" aria-live="polite">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss notification"><X size={14} /></button></div>}
    </div>
  );
}
