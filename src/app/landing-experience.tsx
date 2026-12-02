"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Code2,
  FileCode2,
  Flame,
  GitBranch,
  Layers3,
  LockKeyhole,
  MessageSquareText,
  Network,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Waypoints,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import styles from "./landing.module.css";

const graphNodes = [
  { id: "core", x: 365, y: 276, r: 12, kind: "core" },
  { id: "auth", x: 222, y: 166, r: 7, kind: "pink" },
  { id: "api", x: 497, y: 151, r: 6, kind: "violet" },
  { id: "worker", x: 530, y: 325, r: 7, kind: "pink" },
  { id: "data", x: 338, y: 426, r: 6, kind: "violet" },
  { id: "session", x: 143, y: 302, r: 5, kind: "violet" },
  { id: "billing", x: 356, y: 105, r: 5, kind: "pink" },
  { id: "queue", x: 607, y: 237, r: 4, kind: "violet" },
  { id: "events", x: 447, y: 442, r: 5, kind: "pink" },
  { id: "config", x: 259, y: 465, r: 4, kind: "violet" },
  { id: "search", x: 109, y: 210, r: 4, kind: "pink" },
  { id: "cache", x: 156, y: 397, r: 4, kind: "pink" },
  { id: "tests", x: 573, y: 407, r: 4, kind: "violet" },
  { id: "deploy", x: 624, y: 143, r: 4, kind: "pink" },
  { id: "docs", x: 262, y: 90, r: 4, kind: "violet" },
  { id: "auth-test", x: 76, y: 333, r: 3, kind: "violet" },
  { id: "jobs", x: 478, y: 90, r: 3, kind: "pink" },
  { id: "migration", x: 337, y: 518, r: 3, kind: "pink" },
  { id: "pr", x: 674, y: 297, r: 3, kind: "violet" },
  { id: "readme", x: 184, y: 80, r: 3, kind: "pink" },
  { id: "logger", x: 78, y: 144, r: 3, kind: "violet" },
  { id: "monitor", x: 560, y: 498, r: 3, kind: "pink" },
] as const;

const graphEdges = [
  ["core", "auth"], ["core", "api"], ["core", "worker"], ["core", "data"], ["core", "session"],
  ["core", "billing"], ["core", "events"], ["auth", "session"], ["auth", "search"], ["auth", "auth-test"],
  ["api", "deploy"], ["api", "queue"], ["api", "billing"], ["worker", "queue"], ["worker", "tests"],
  ["worker", "events"], ["data", "migration"], ["data", "config"], ["data", "events"], ["session", "cache"],
  ["billing", "jobs"], ["billing", "pr"], ["tests", "monitor"], ["config", "cache"], ["docs", "billing"],
  ["readme", "docs"], ["logger", "search"], ["deploy", "pr"], ["monitor", "events"], ["queue", "pr"],
] as const;

const graphLabels = [
  { text: "ARCHITECTURE", x: "48%", y: "38%" },
  { text: "DEPENDENCIES", x: "75%", y: "28%" },
  { text: "DECISIONS", x: "71%", y: "75%" },
  { text: "COMMITS", x: "25%", y: "73%" },
] as const;

const steps: { number: string; title: string; text: string; icon: LucideIcon }[] = [
  { number: "01", title: "Connect", text: "Choose a GitHub repository. PHOENIX starts with the evidence already in your codebase.", icon: GitBranch },
  { number: "02", title: "Investigate", text: "Trace files, commits, pull requests, issues, dependencies, and documentation.", icon: Search },
  { number: "03", title: "Reconstruct", text: "Bring scattered technical context into a connected map of the system.", icon: Waypoints },
  { number: "04", title: "Detect", text: "See where knowledge is concentrated, missing, or difficult to hand over.", icon: ShieldCheck },
  { number: "05", title: "Transfer", text: "Give the next developer a grounded path into the project and its history.", icon: ArrowUpRight },
];

const features: { label: string; title: string; text: string; icon: LucideIcon; visual: string }[] = [
  { label: "01 / RECONSTRUCT", title: "Engineering archaeologist", text: "Follow the trail from code to commit to conversation. Recover the context behind how a system came to be.", icon: Search, visual: "archaeology" },
  { label: "02 / CONNECT", title: "An engineering knowledge graph", text: "Explore how developers, modules, dependencies, issues, and decisions connect across a repository.", icon: Network, visual: "knowledge" },
  { label: "03 / ANTICIPATE", title: "Developer departure simulator", text: "Understand where ownership is concentrated and which areas need a stronger handover.", icon: Users, visual: "departure" },
  { label: "04 / CAPTURE", title: "Knowledge capture", text: "Turn hard-to-document context into useful, searchable engineering notes through guided interviews.", icon: MessageSquareText, visual: "capture" },
  { label: "05 / ONBOARD", title: "Successor mode", text: "Help incoming developers ask repository questions and follow answers back to their evidence.", icon: BookOpen, visual: "successor" },
  { label: "06 / PREPARE", title: "Successor readiness", text: "See what a new maintainer can learn from the available code, documentation, tests, and history.", icon: Check, visual: "readiness" },
];

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Brand() {
  return (
    <Link className={styles.brand} href="/" aria-label="PHOENIX home">
      <span className={styles.brandMark}><Flame size={18} strokeWidth={2.2} /></span>
      <span>PHOENIX</span>
    </Link>
  );
}

function NetworkScene({ selected, onSelect, compact = false }: { selected?: string; onSelect?: (id: string) => void; compact?: boolean }) {
  const activeNodes = new Set<string>();
  if (selected) {
    activeNodes.add(selected);
    graphEdges.forEach(([source, target]) => {
      if (source === selected) activeNodes.add(target);
      if (target === selected) activeNodes.add(source);
    });
  }

  return (
    <div className={`${styles.networkScene} ${compact ? styles.networkCompact : ""}`} aria-label="Interactive map of engineering knowledge">
      <div className={styles.networkAura} />
      <svg className={styles.networkSvg} viewBox="0 0 740 560" role="img" aria-label="Connected repository files, people, and engineering decisions">
        <defs>
          <radialGradient id="phoenix-core">
            <stop offset="0" stopColor="#fbcfe8" stopOpacity=".95" />
            <stop offset=".25" stopColor="#f472b6" stopOpacity=".55" />
            <stop offset="1" stopColor="#c084fc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="phoenix-link" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#f472b6" />
            <stop offset="1" stopColor="#c084fc" />
          </linearGradient>
        </defs>
        <g className={styles.networkLines}>
          {graphEdges.map(([source, target], index) => {
            const from = graphNodes.find((node) => node.id === source)!;
            const to = graphNodes.find((node) => node.id === target)!;
            const highlighted = !selected || activeNodes.has(source) && activeNodes.has(target);
            return <line key={`${source}-${target}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={highlighted ? styles.networkLineActive : styles.networkLine} style={{ animationDelay: `${(index % 9) * -0.31}s` }} />;
          })}
        </g>
        <g className={styles.networkDots}>
          {graphNodes.map((node) => {
            const active = !selected || activeNodes.has(node.id);
            return (
              <g
                key={node.id}
                className={`${styles.networkNode} ${active ? styles.networkNodeActive : styles.networkNodeDim}`}
                onClick={onSelect ? () => onSelect(node.id) : undefined}
                onKeyDown={onSelect ? (event) => { if (event.key === "Enter" || event.key === " ") onSelect(node.id); } : undefined}
                role={onSelect ? "button" : undefined}
                tabIndex={onSelect ? 0 : undefined}
                aria-label={onSelect ? `Highlight ${node.id} and connected knowledge` : undefined}
              >
                {node.kind === "core" && <circle cx={node.x} cy={node.y} r="66" fill="url(#phoenix-core)" />}
                <circle cx={node.x} cy={node.y} r={node.r * 3.1} className={node.kind === "pink" ? styles.nodeGlowPink : styles.nodeGlowViolet} />
                <circle cx={node.x} cy={node.y} r={node.r} className={node.kind === "core" ? styles.nodeCore : node.kind === "pink" ? styles.nodePink : styles.nodeViolet} />
                {node.kind === "core" && <circle cx={node.x} cy={node.y} r="22" className={styles.coreRing} />}
              </g>
            );
          })}
        </g>
      </svg>
      {!compact && graphLabels.map((label) => <span key={label.text} className={styles.graphLabel} style={{ left: label.x, top: label.y }}>{label.text}</span>)}
      {!compact && <div className={styles.graphCaption}><span className={styles.liveDot} /> KNOWLEDGE TAKING SHAPE</div>}
    </div>
  );
}

function HeroNetwork() {
  return (
    <div className={styles.heroVisual}>
      <div className={styles.heroVisualTop}>
        <div><span className={styles.windowDot} /><span className={styles.windowDot} /><span className={styles.windowDot} /></div>
        <span className={styles.visualEyebrow}><span className={styles.liveDot} /> REPOSITORY MEMORY</span>
        <span className={styles.visualCode}>PHX / 001</span>
      </div>
      <div className={styles.heroNetworkFrame}><NetworkScene /></div>
      <div className={styles.heroVisualFooter}>
        <span><i className={styles.legendPink} /> CODE &amp; MODULES</span>
        <span><i className={styles.legendViolet} /> PEOPLE &amp; DECISIONS</span>
        <span className={styles.collecting}><Radio size={12} /> PRESERVING CONTEXT</span>
      </div>
      <div className={styles.floatingNote}><Sparkles size={13} /><span>Connections become<br /><strong>understanding.</strong></span></div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, text, centered = false }: { eyebrow: string; title: ReactNode; text?: string; centered?: boolean }) {
  return (
    <div className={`${styles.sectionHeading} ${centered ? styles.centered : ""}`}>
      <div className={styles.eyebrow}><span />{eyebrow}</div>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

function SmallGraph({ lost = false }: { lost?: boolean }) {
  return (
    <svg className={`${styles.smallGraph} ${lost ? styles.smallGraphLost : ""}`} viewBox="0 0 320 170" aria-hidden="true">
      <g>
        <path d="M37 89 91 47 143 84 193 39 252 63 286 116M37 89 77 132 143 84 164 138 252 63M91 47 107 19 193 39 228 18M193 39 209 101 286 116 252 63M77 132 164 138 209 101" />
      </g>
      {[[37,89],[91,47],[143,84],[193,39],[252,63],[286,116],[77,132],[164,138],[209,101],[107,19],[228,18]].map(([x,y],i) =>
        <circle key={`${x}-${y}`} cx={x} cy={y} r={i === 2 || i === 4 ? 5 : 3.5} className={i % 3 === 0 ? styles.smallNodeViolet : styles.smallNodePink} />,
      )}
      {lost && <><path d="M192 39 252 63M209 101 286 116M37 89 77 132" className={styles.cutLine} /><circle cx="252" cy="63" r="13" className={styles.gapHalo} /></>}
    </svg>
  );
}

function FeatureVisual({ type }: { type: string }) {
  if (type === "archaeology") return (
    <div className={styles.flowVisual}>
      <div className={styles.flowSource}><span><FileCode2 size={13} /> auth/session.ts</span><span><GitBranch size={13} /> PR #184</span><span><Terminal size={13} /> commit 9f2a…</span></div>
      <div className={styles.flowBeam}><span /><span /><span /></div>
      <div className={styles.insightCard}><Sparkles size={14} /><strong>Why Redis?</strong><small>Evidence found in 3 commits</small><span className={styles.evidenceLine} /></div>
    </div>
  );
  if (type === "knowledge") return <div className={styles.miniMap}><SmallGraph /><span className={styles.miniMapBadge}><Network size={11} /> 42 connections</span></div>;
  if (type === "departure") return (
    <div className={styles.peopleVisual}>
      <div className={styles.personHub}><Users size={16} /><span>Maya Chen</span><small>KEY CONTRIBUTOR</small></div>
      <div className={styles.departureLinks}><i /><i /><i /></div>
      <div className={styles.riskStack}><span><b /> auth/session.ts <strong>HIGH</strong></span><span><b /> payments/worker.ts <strong>MED</strong></span><span><b /> deploy/runbook.md <strong>GAP</strong></span></div>
    </div>
  );
  if (type === "capture") return (
    <div className={styles.chatVisual}>
      <span className={styles.chatPrompt}>Why does the worker retry three times?</span>
      <span className={styles.chatAnswer}><Sparkles size={12} /> We added retries after a timeout in the billing provider. The limit prevents duplicate charges.<small>Saved as an engineering decision</small></span>
      <div className={styles.chatComposer}><span>Capture context…</span><MessageSquareText size={13} /></div>
    </div>
  );
  if (type === "successor") return (
    <div className={styles.successorVisual}>
      <div className={styles.question}><span>Q</span>Where is session expiry handled?</div>
      <div className={styles.answer}><Sparkles size={13} /><div><strong>In the auth middleware</strong><p>Sessions expire after 24 hours; refresh tokens are rotated on use.</p><code>src/auth/session.ts · line 42</code></div></div>
    </div>
  );
  return (
    <div className={styles.readinessVisual}>
      <div className={styles.readinessRing}><span><strong>Ready</strong><small>to hand over</small></span></div>
      <div className={styles.readinessChecks}><span><Check size={12} /> Codebase map</span><span><Check size={12} /> Test coverage</span><span><CircleHelp size={12} /> Deployment notes</span></div>
    </div>
  );
}

function ProblemNetwork({ preserved }: { preserved: boolean }) {
  return (
    <div className={`${styles.problemNetwork} ${preserved ? styles.problemNetworkPreserved : ""}`}>
      <SmallGraph lost={!preserved} />
      {preserved && <div className={styles.preservedStamp}><Check size={11} /> KNOWLEDGE PRESERVED</div>}
    </div>
  );
}

function DashboardPreview() {
  const [selectedNode, setSelectedNode] = useState("core");
  return (
    <div className={styles.dashboard}>
      <div className={styles.dashboardTopbar}>
        <div className={styles.dashboardBrand}><span><Flame size={12} /></span> PHOENIX <i>/</i> <strong>phoenix-demo</strong></div>
        <span className={styles.demoBadge}>ILLUSTRATIVE DEMO DATA</span>
        <span className={styles.previewButton}>Preview <ArrowUpRight size={12} /></span>
      </div>
      <div className={styles.dashboardBody}>
        <aside className={styles.dashboardRail}>
          <span className={styles.railActive}><Layers3 size={14} /></span><span><Network size={14} /></span><span><ShieldCheck size={14} /></span><span><BookOpen size={14} /></span>
          <span className={styles.railAvatar}>P</span>
        </aside>
        <div className={styles.dashboardContent}>
          <div className={styles.dashboardHeading}><div><small>REPOSITORY CONTINUITY</small><h3>phoenix-demo <span className={styles.demoBadgeSmall}>DEMO</span></h3></div><span className={styles.updated}><i /> Evidence map generated</span></div>
          <div className={styles.dashboardGrid}>
            <div className={styles.scorePanel}>
              <span className={styles.metricLabel}>CONTINUITY SCORE <span title="Illustrative demo score. Not based on a live repository.">ⓘ</span></span>
              <div className={styles.scoreRow}><div className={styles.scoreRing}><div><strong>68</strong><small>/100</small></div></div><div><b>Needs attention</b><p>Illustrative demo score, not a live analysis.</p></div></div>
              <div className={styles.scoreTrack}><span style={{ width: "68%" }} /></div>
              <div className={styles.scoreScale}><span>Knowledge coverage</span><strong>68%</strong></div>
            </div>
            <div className={styles.dashboardGraph}>
              <div className={styles.graphPanelHead}><span className={styles.metricLabel}>ENGINEERING KNOWLEDGE GRAPH</span><span>CLICK A NODE</span></div>
              <div className={styles.graphPanelBody}><NetworkScene compact selected={selectedNode} onSelect={setSelectedNode} /></div>
              <div className={styles.selectedNode}><span className={styles.selectedDot} /> Highlighting <strong>{selectedNode === "core" ? "repository core" : selectedNode}</strong> + connected nodes</div>
            </div>
            <div className={styles.riskPanel}>
              <div className={styles.panelTitle}><span className={styles.metricLabel}>KNOWLEDGE GAPS</span><span className={styles.gapCount}>3 to review</span></div>
              <div className={styles.riskItem} title="A critical module has limited documented ownership context." tabIndex={0}><span className={styles.riskIcon}><Code2 size={12} /></span><span><strong>Authentication flow</strong><small>Limited handover context</small></span><b>HIGH</b></div>
              <div className={styles.riskItem} title="The repository has incomplete deployment documentation." tabIndex={0}><span className={styles.riskIcon}><Workflow size={12} /></span><span><strong>Deployment steps</strong><small>Runbook needs review</small></span><b>GAP</b></div>
              <div className={styles.riskItem} title="Some architectural decisions are not recorded in project documentation." tabIndex={0}><span className={styles.riskIcon}><GitBranch size={12} /></span><span><strong>Queue retries</strong><small>Decision not documented</small></span><b>MED</b></div>
            </div>
            <div className={styles.discoveryPanel}>
              <div className={styles.panelTitle}><span className={styles.metricLabel}>RECENT DISCOVERIES</span><span className={styles.discoverySource}>EVIDENCE LINKED</span></div>
              <div className={styles.discovery}><span><FileCode2 size={12} /></span><div><strong>Session refresh lives in auth middleware</strong><small>src/auth/session.ts · commit 9f2a…</small></div><ArrowUpRight size={12} /></div>
              <div className={styles.discovery}><span><GitBranch size={12} /></span><div><strong>Billing retries were added after provider timeouts</strong><small>PR #184 · 3 supporting commits</small></div><ArrowUpRight size={12} /></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingExperience() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main id="top" className={styles.site}>
      <div className={styles.ambient} aria-hidden="true" />
      <header className={styles.header}>
        <div className={styles.navWrap}>
          <Brand />
          <button className={styles.menuToggle} aria-expanded={menuOpen} aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
          <nav className={`${styles.navLinks} ${menuOpen ? styles.navOpen : ""}`} aria-label="Main navigation">
            <a href="#problem" onClick={() => setMenuOpen(false)}>Why PHOENIX</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#capabilities" onClick={() => setMenuOpen(false)}>Capabilities</a>
            <a href="#product" onClick={() => setMenuOpen(false)}>Product</a>
          </nav>
          <div className={styles.navActions}>
            <Link className={styles.loginLink} href="/auth">Log in</Link>
            <Link className={styles.navCta} href="/auth">Start with PHOENIX <ArrowRight size={14} /></Link>
          </div>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <div className={styles.pill}><span className={styles.liveDot} /> AI-POWERED SOFTWARE CONTINUITY</div>
            <h1>Your developers leave.<br />Your software shouldn’t <span>lose its memory.</span></h1>
            <p className={styles.heroText}>PHOENIX reconstructs engineering knowledge, exposes critical gaps, and helps the next developer take over with confidence. Your codebase deserves a memory of its own.</p>
            <div className={styles.heroActions}>
              <a className={styles.primaryCta} href="#product">Explore PHOENIX <ArrowRight size={15} /></a>
              <a className={styles.secondaryCta} href="#how-it-works"><span className={styles.playIcon}>▶</span> See how it works</a>
            </div>
            <div className={styles.capabilityLine}>
              <span><Check size={13} /> Understand any codebase</span>
              <span><Check size={13} /> Detect continuity risks</span>
              <span><Check size={13} /> Prepare the next developer</span>
            </div>
            <div className={styles.heroFootnote}><LockKeyhole size={12} /> Your code stays yours. Your context stays with the project.</div>
          </div>
          <HeroNetwork />
        </div>
        <div className={styles.heroBottom}><span>ENGINEERING KNOWLEDGE, MADE DURABLE</span><span>SCROLL TO EXPLORE <ArrowDownRight size={13} /></span></div>
      </section>

      <section className={styles.problemSection} id="problem">
        <Reveal>
          <SectionHeading eyebrow="THE CONTINUITY PROBLEM" title={<>When a developer leaves,<br className={styles.desktopBreak} /> what leaves with them?</>} text="The code remains. The reasoning, the workarounds, the deployment instincts? Often, those don’t." centered />
        </Reveal>
        <div className={styles.problemCompare}>
          <Reveal className={styles.problemCard}>
            <div className={styles.problemCardHead}><span className={styles.problemIndex}>01</span><span className={styles.problemLabel}>WITHOUT PHOENIX</span><span className={styles.statusLost}>CONTEXT LOST</span></div>
            <h3>The code is here.<br /><span>The understanding isn’t.</span></h3>
            <ProblemNetwork preserved={false} />
            <ul className={styles.problemList}>
              <li><span>−</span> Critical decisions were never written down</li>
              <li><span>−</span> A legacy module has only one known owner</li>
              <li><span>−</span> Deployment steps live in someone’s memory</li>
              <li><span>−</span> New maintainers start by guessing</li>
            </ul>
          </Reveal>
          <Reveal className={styles.problemCard}>
            <div className={styles.problemCardHead}><span className={styles.problemIndex}>02</span><span className={styles.problemLabel}>WITH PHOENIX</span><span className={styles.statusSaved}>KNOWLEDGE CONNECTED</span></div>
            <h3>The code is here.<br /><span>Now its context is, too.</span></h3>
            <ProblemNetwork preserved />
            <ul className={styles.problemList}>
              <li><Check size={13} /> Engineering history connects to its evidence</li>
              <li><Check size={13} /> Ownership gaps are easier to spot early</li>
              <li><Check size={13} /> Missing handover knowledge gets surfaced</li>
              <li><Check size={13} /> The next developer has somewhere to start</li>
            </ul>
          </Reveal>
        </div>
      </section>

      <section className={styles.workflowSection} id="how-it-works">
        <Reveal><SectionHeading eyebrow="A MEMORY LAYER FOR SOFTWARE" title={<>From scattered code<br />to preserved knowledge.</>} text="PHOENIX turns the traces your team already leaves behind into a map the next person can use." /></Reveal>
        <div className={styles.steps}>
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <Reveal className={styles.step} key={step.number}>
                <div className={styles.stepTop}><span>{step.number}</span>{index < steps.length - 1 && <i />}</div>
                <div className={styles.stepIcon}><Icon size={17} /></div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className={styles.featuresSection} id="capabilities">
        <Reveal><SectionHeading eyebrow="WHAT PHOENIX DOES" title={<>Not another coding assistant.<br /><span>A memory layer for software.</span></>} text="Understand how a system works, why it works that way, and what the next maintainer needs to know." centered /></Reveal>
        <div className={styles.featureGrid}>
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Reveal className={styles.featureCard} key={feature.label}>
                <div className={styles.featureTop}><span>{feature.label}</span><Icon size={16} /></div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
                <FeatureVisual type={feature.visual} />
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className={styles.productSection} id="product">
        <Reveal>
          <SectionHeading eyebrow="A CLEARER VIEW OF YOUR CODEBASE" title={<>See what the project<br />knows — and what it doesn’t.</>} text="A connected view of ownership, evidence, and handover gaps. Always grounded in repository context." />
        </Reveal>
        <Reveal className={styles.dashboardReveal}>
          <DashboardPreview />
          <p className={styles.demoDisclaimer}><CircleHelp size={12} /> Dashboard values and repository evidence shown here are illustrative demo content, not findings from a live repository.</p>
        </Reveal>
      </section>

      <section className={styles.differenceSection}>
        <Reveal><SectionHeading eyebrow="THE PHOENIX DIFFERENCE" title={<>Code tells you what a system does.<br /><span>PHOENIX helps explain why.</span></>} centered /></Reveal>
        <div className={styles.differenceGrid}>
          <Reveal className={styles.differenceItem}><span className={styles.differenceIcon}><FileCode2 size={17} /></span><span className={styles.differenceNumber}>01</span><h3>Evidence-backed knowledge</h3><p>Reconstructed context should lead back to its source: a file, commit, pull request, or document.</p></Reveal>
          <Reveal className={styles.differenceItem}><span className={styles.differenceIcon}><ShieldCheck size={17} /></span><span className={styles.differenceNumber}>02</span><h3>Explainable continuity risks</h3><p>Understand why a gap matters through visible repository evidence, not an unexplained AI score.</p></Reveal>
          <Reveal className={styles.differenceItem}><span className={styles.differenceIcon}><Users size={17} /></span><span className={styles.differenceNumber}>03</span><h3>Knowledge that moves forward</h3><p>Help the next developer become confident in the system — not just generate another block of code.</p></Reveal>
        </div>
      </section>

      <section className={styles.finalCta}>
        <div className={styles.ctaGlow} aria-hidden="true" />
        <div className={styles.ctaNetwork} aria-hidden="true"><NetworkScene /></div>
        <Reveal className={styles.ctaContent}>
          <div className={styles.pill}><span className={styles.liveDot} /> BUILT FOR WHAT COMES NEXT</div>
          <h2>Build software that<br /><span>outlives its creators.</span></h2>
          <p>Preserve the knowledge behind every commit. Prepare every successor. Keep every project moving forward.</p>
          <Link className={styles.primaryCta} href="/auth">Discover PHOENIX <ArrowRight size={15} /></Link>
        </Reveal>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <div className={styles.footerBrand}><Brand /><p>Software should outlive its creators.</p></div>
          <div className={styles.footerLinks}><a href="#capabilities">Features</a><a href="#how-it-works">How it works</a><a href="https://github.com/Aarya-Chaudhari/Phoenix" target="_blank" rel="noreferrer">GitHub <GitBranch size={13} /></a><a href="#problem">About</a></div>
          <Link className={styles.footerCta} href="/auth">Start preserving knowledge <ChevronRight size={14} /></Link>
        </div>
        <div className={styles.footerBottom}><span>PHOENIX</span><span>PHOENIX <i /> SOFTWARE SHOULD OUTLIVE ITS CREATORS.</span><a href="#top" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Back to top ↑</a></div>
      </footer>
    </main>
  );
}
