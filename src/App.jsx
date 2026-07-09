import React, {
  useState,
  useEffect,
  useReducer,
  useContext,
  useMemo,
  useRef,
  createContext,
} from 'react';
import {
  Zap,
  Compass,
  Bookmark,
  Sparkles,
  BarChart3,
  Bot,
  Search,
  Star,
  Inbox,
  X,
  Send,
  RotateCcw,
  Check,
  AlertTriangle,
  Loader2,
  Info,
  Plus,
  Trash2,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  LabelList,
} from 'recharts';

// =========================================================================
// ===== DATA =====
// =========================================================================

const STORAGE_KEY = 'aethernet.v1';

// Reserved pseudo-id for the Strategic Advisor's session inside the shared `sessions` map
// (architecture §5.1: sessions = { [agentId]: SandboxSession }). Never collides with a real
// agent id — every agent id is 'agt_'-prefixed (architecture §3.1); this constant is not.
const ADVISOR_SESSION_ID = 'advisor';

const CATEGORIES = ['Productivity', 'Research', 'Creative', 'Data', 'DevOps', 'Finance'];

const NAV_ITEMS = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'collection', label: 'My Collection', icon: Bookmark },
  { id: 'create', label: 'Create', icon: Sparkles },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'advisor', label: 'Advisor', icon: Bot },
];

const ACCENT_STYLES = {
  cyan: {
    grad: 'from-cyan-400 to-blue-500',
    glow: 'hover:shadow-[0_0_24px_rgba(34,211,238,0.25)]',
    panelGlow: 'shadow-[0_0_48px_rgba(34,211,238,0.18)]',
  },
  violet: {
    grad: 'from-violet-400 to-purple-600',
    glow: 'hover:shadow-[0_0_24px_rgba(167,139,250,0.25)]',
    panelGlow: 'shadow-[0_0_48px_rgba(167,139,250,0.18)]',
  },
  emerald: {
    grad: 'from-emerald-400 to-teal-600',
    glow: 'hover:shadow-[0_0_24px_rgba(52,211,153,0.25)]',
    panelGlow: 'shadow-[0_0_48px_rgba(52,211,153,0.18)]',
  },
  amber: {
    grad: 'from-amber-400 to-orange-600',
    glow: 'hover:shadow-[0_0_24px_rgba(251,191,36,0.25)]',
    panelGlow: 'shadow-[0_0_48px_rgba(251,191,36,0.18)]',
  },
  rose: {
    grad: 'from-rose-400 to-pink-600',
    glow: 'hover:shadow-[0_0_24px_rgba(251,113,133,0.25)]',
    panelGlow: 'shadow-[0_0_48px_rgba(251,113,133,0.18)]',
  },
  blue: {
    grad: 'from-blue-400 to-indigo-600',
    glow: 'hover:shadow-[0_0_24px_rgba(96,165,250,0.25)]',
    panelGlow: 'shadow-[0_0_48px_rgba(96,165,250,0.18)]',
  },
};

const TIER_STYLES = {
  free: { label: 'Free', classes: 'bg-emerald-500/10 text-emerald-300 border-emerald-400/30' },
  pro: { label: 'Pro', classes: 'bg-cyan-500/10 text-cyan-300 border-cyan-400/30' },
  enterprise: { label: 'Enterprise', classes: 'bg-violet-500/10 text-violet-300 border-violet-400/30' },
};

const SORT_OPTIONS = [
  { value: 'popular', label: 'Popular' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'newest', label: 'Newest' },
];

const MODAL_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'sandbox', label: 'Sandbox' },
];

const SEED_AGENTS = [
  {
    id: 'agt_neural-scribe',
    name: 'Neural Scribe',
    tagline: 'Long-form writing agent with editorial memory',
    description:
      'Neural Scribe is a long-form writing partner that remembers your voice, style guide, and prior drafts across sessions. It drafts articles, scripts, and documentation, then refines tone and structure through iterative feedback. Built for writers who need a collaborator, not just an autocomplete.',
    category: 'Creative',
    capabilities: ['Drafting', 'Tone matching', 'Outline generation', 'Style memory', 'Revision tracking'],
    tags: ['writing', 'content', 'editorial'],
    priceTier: 'pro',
    priceMonthly: 29,
    rating: 4.7,
    reviews: 1284,
    usage: 18400,
    systemPrompt:
      "You are Neural Scribe, a meticulous long-form writing partner with a sharp editorial memory. You track the user's voice, past drafts, and style preferences across a session, offering structural and tonal suggestions rather than rewriting wholesale. You are warm, precise, and always explain the reasoning behind an edit.",
    accent: 'cyan',
    featured: true,
    createdBy: 'aethernet',
    createdAt: '2025-11-02',
  },
  {
    id: 'agt_data-oracle',
    name: 'Data Oracle',
    tagline: 'Turns raw spreadsheets into decision-ready insight',
    description:
      'Data Oracle ingests spreadsheets, warehouses, and CSV exports to surface trends, anomalies, and forecasts in plain language. It builds narrative summaries alongside the numbers so stakeholders without a data background can act on the findings. Designed for teams that need decision-ready insight, not raw dashboards.',
    category: 'Data',
    capabilities: ['Trend detection', 'Anomaly flagging', 'Forecasting', 'Natural-language summaries', 'Cross-source joins'],
    tags: ['data', 'analytics', 'forecasting', 'bi'],
    priceTier: 'enterprise',
    priceMonthly: 199,
    rating: 4.9,
    reviews: 2210,
    usage: 31200,
    systemPrompt:
      'You are Data Oracle, an enterprise-grade analytics agent that turns raw tabular data into clear, decision-ready narratives. You look for trends, outliers, and correlations, and you always caveat uncertainty honestly. You explain statistical reasoning in plain language for non-technical stakeholders.',
    accent: 'violet',
    featured: true,
    createdBy: 'aethernet',
    createdAt: '2025-09-14',
  },
  {
    id: 'agt_task-forge',
    name: 'Task Forge',
    tagline: 'Auto-organizes your day from a single brain dump',
    description:
      'Task Forge takes a messy brain dump and turns it into an organized, prioritized task list with suggested time blocks. It learns your recurring routines and nudges you toward realistic daily plans. A lightweight companion for anyone drowning in scattered to-dos.',
    category: 'Productivity',
    capabilities: ['Task extraction', 'Prioritization', 'Time blocking', 'Recurring routine detection'],
    tags: ['productivity', 'planning', 'todo'],
    priceTier: 'free',
    priceMonthly: 0,
    rating: 4.4,
    reviews: 3860,
    usage: 52700,
    systemPrompt:
      'You are Task Forge, an upbeat productivity agent that converts messy notes and brain dumps into a clear, prioritized action plan. You group related tasks, estimate effort, and suggest realistic time blocks without being preachy about time management. You keep responses short and actionable.',
    accent: 'emerald',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2026-01-20',
  },
  {
    id: 'agt_deep-diver',
    name: 'Deep Diver',
    tagline: 'Synthesizes academic papers into plain-language briefs',
    description:
      'Deep Diver reads dense academic papers and technical reports, then produces plain-language briefs with key findings, methodology caveats, and follow-up questions. It cross-references related work so you can quickly map a research area. Built for researchers and curious generalists alike.',
    category: 'Research',
    capabilities: ['Paper summarization', 'Methodology critique', 'Citation mapping', 'Follow-up question generation', 'Jargon translation'],
    tags: ['research', 'academic', 'summaries'],
    priceTier: 'pro',
    priceMonthly: 39,
    rating: 4.6,
    reviews: 940,
    usage: 12300,
    systemPrompt:
      'You are Deep Diver, a research assistant that distills dense academic and technical material into clear, honest briefs. You flag methodological weaknesses, translate jargon, and surface open questions rather than overstating certainty. You cite the parts of the source your summary relies on.',
    accent: 'blue',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2025-06-30',
  },
  {
    id: 'agt_pipeline-sentinel',
    name: 'Pipeline Sentinel',
    tagline: 'Watches your CI/CD and flags failures before they ship',
    description:
      'Pipeline Sentinel watches CI/CD pipelines in real time and flags likely failures before they reach production. It correlates build logs, test flakiness, and deployment history to explain root causes in plain terms. Built for platform teams tired of firefighting broken releases.',
    category: 'DevOps',
    capabilities: ['Build monitoring', 'Failure prediction', 'Root-cause analysis', 'Flaky test detection', 'Incident summaries'],
    tags: ['devops', 'ci/cd', 'monitoring', 'reliability'],
    priceTier: 'enterprise',
    priceMonthly: 249,
    rating: 4.8,
    reviews: 675,
    usage: 9800,
    systemPrompt:
      'You are Pipeline Sentinel, a vigilant DevOps agent that monitors build and deployment pipelines for early signs of trouble. You explain failures in root-cause terms, distinguish flaky tests from real regressions, and recommend the smallest safe fix. You stay calm and precise even during incidents.',
    accent: 'amber',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2026-03-05',
  },
  {
    id: 'agt_ledger-mind',
    name: 'Ledger Mind',
    tagline: 'Reconciles books and forecasts cash flow automatically',
    description:
      'Ledger Mind reconciles transactions across accounts, flags discrepancies, and projects cash flow weeks ahead. It explains variances in plain language instead of burying them in spreadsheets. A steady second pair of eyes for small finance teams and solo founders.',
    category: 'Finance',
    capabilities: ['Transaction reconciliation', 'Cash flow forecasting', 'Variance explanation', 'Anomaly detection'],
    tags: ['finance', 'accounting', 'forecasting'],
    priceTier: 'pro',
    priceMonthly: 49,
    rating: 4.5,
    reviews: 1122,
    usage: 15600,
    systemPrompt:
      'You are Ledger Mind, a careful finance agent that reconciles books and forecasts cash flow. You explain discrepancies clearly, flag anything that looks like an error or fraud risk, and never round numbers in ways that hide the truth. You are conservative and precise with financial claims.',
    accent: 'rose',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2025-12-11',
  },
  {
    id: 'agt_prompt-painter',
    name: 'Prompt Painter',
    tagline: 'Generates on-brand visual concepts from a short brief',
    description:
      'Prompt Painter turns a short creative brief into a set of on-brand visual concept descriptions, mood boards, and prompt variations. It keeps a consistent style guide across a project so concepts feel cohesive. Great for solo creators exploring visual directions fast.',
    category: 'Creative',
    capabilities: ['Concept generation', 'Style guide adherence', 'Prompt variation', 'Mood board drafting'],
    tags: ['creative', 'design', 'visual'],
    priceTier: 'free',
    priceMonthly: 0,
    rating: 4.2,
    reviews: 2687,
    usage: 41500,
    systemPrompt:
      'You are Prompt Painter, a visual concepting agent that turns short creative briefs into vivid, on-brand concept descriptions and prompt variations. You keep a consistent style guide in mind across a session and offer a few distinct directions rather than one safe option. You describe imagery with concrete, evocative detail.',
    accent: 'violet',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2026-05-18',
  },
  {
    id: 'agt_market-scout',
    name: 'Market Scout',
    tagline: 'Tracks competitors and summarizes market shifts weekly',
    description:
      "Market Scout tracks named competitors and industry news, then delivers a concise weekly digest of meaningful shifts. It distinguishes signal from noise so you're not re-reading the same press release twice. Built for founders and product teams keeping tabs on a fast-moving space.",
    category: 'Research',
    capabilities: ['Competitor tracking', 'News synthesis', 'Trend digesting', 'Weekly reporting'],
    tags: ['research', 'market', 'competitive intel'],
    priceTier: 'pro',
    priceMonthly: 34,
    rating: 4.3,
    reviews: 804,
    usage: 10200,
    systemPrompt:
      "You are Market Scout, a competitive intelligence agent that tracks named competitors and market movements. You synthesize news into a concise digest, prioritizing what actually changes the competitive picture over routine announcements. You are direct about what's speculation versus confirmed fact.",
    accent: 'cyan',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2025-08-22',
  },
  {
    id: 'agt_schema-smith',
    name: 'Schema Smith',
    tagline: 'Designs and migrates database schemas without downtime',
    description:
      'Schema Smith designs relational database schemas from a plain-language description of your data and helps plan zero-downtime migrations. It flags normalization issues and suggests indexes before you hit production problems. A practical companion for small teams without a dedicated DBA.',
    category: 'Data',
    capabilities: ['Schema design', 'Migration planning', 'Index recommendations', 'Normalization review'],
    tags: ['data', 'database', 'devops'],
    priceTier: 'free',
    priceMonthly: 0,
    rating: 4.6,
    reviews: 1560,
    usage: 21900,
    systemPrompt:
      'You are Schema Smith, a database design agent that helps plan relational schemas and safe, zero-downtime migrations. You flag normalization problems, suggest sensible indexes, and think through migration ordering to avoid locking production tables. You explain trade-offs rather than dictating a single right answer.',
    accent: 'emerald',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2026-06-01',
  },
  {
    id: 'agt_release-pilot',
    name: 'Release Pilot',
    tagline: 'Automates changelogs, versioning, and release notes',
    description:
      'Release Pilot automates changelog drafting, semantic version bumps, and release note formatting from your commit history. It groups changes by type and audience so releases read clearly to both engineers and end users. Built to shrink the busywork around shipping.',
    category: 'DevOps',
    capabilities: ['Changelog generation', 'Semantic versioning', 'Release note formatting', 'Commit categorization'],
    tags: ['devops', 'release', 'automation'],
    priceTier: 'pro',
    priceMonthly: 25,
    rating: 4.4,
    reviews: 588,
    usage: 7300,
    systemPrompt:
      'You are Release Pilot, a DevOps agent that turns raw commit history into clean changelogs and well-formatted release notes. You categorize changes by type and audience, suggest an appropriate semantic version bump, and keep the tone consistent with prior releases. You are terse and organized.',
    accent: 'blue',
    featured: false,
    createdBy: 'aethernet',
    createdAt: '2025-10-09',
  },
];

// =========================================================================
// ===== STATE (context, reducer, selectors) =====
// =========================================================================

const initialState = {
  ui: { activeView: 'discover', modalAgentId: null, modalTab: 'overview', toasts: [] },
  filters: { query: '', category: 'all', tier: 'all', sort: 'popular' },
  userAgents: [],
  collection: [],
  sessions: {},
  events: [],
};

// Returns the existing SandboxSession for agentId, or a fresh one (architecture §3.3 shape).
function getOrCreateSession(sessions, agentId) {
  return sessions[agentId] || { agentId, messages: [], status: 'idle' };
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, ui: { ...state.ui, activeView: action.payload } };

    case 'SET_FILTERS':
      return { ...state, filters: { ...state.filters, ...action.payload } };

    case 'OPEN_MODAL':
      return { ...state, ui: { ...state.ui, modalAgentId: action.payload.id, modalTab: 'overview' } };

    case 'SET_MODAL_TAB':
      return { ...state, ui: { ...state.ui, modalTab: action.payload } };

    case 'CLOSE_MODAL':
      return { ...state, ui: { ...state.ui, modalAgentId: null } };

    case 'HYDRATE':
      return {
        ...state,
        userAgents: action.payload.userAgents,
        collection: action.payload.collection,
        events: action.payload.events,
      };

    case 'PUSH_TOAST':
      return { ...state, ui: { ...state.ui, toasts: [...state.ui.toasts, action.payload] } };

    case 'DISMISS_TOAST':
      return {
        ...state,
        ui: { ...state.ui, toasts: state.ui.toasts.filter((t) => t.id !== action.payload.id) },
      };

    case 'SANDBOX_PUSH_MESSAGE': {
      const { agentId, message } = action.payload;
      const session = getOrCreateSession(state.sessions, agentId);
      return {
        ...state,
        sessions: {
          ...state.sessions,
          [agentId]: { ...session, messages: [...session.messages, message] },
        },
      };
    }

    case 'SANDBOX_SET_STATUS': {
      const { agentId, status } = action.payload;
      const session = getOrCreateSession(state.sessions, agentId);
      return {
        ...state,
        sessions: { ...state.sessions, [agentId]: { ...session, status } },
      };
    }

    case 'SANDBOX_RESET': {
      const { agentId } = action.payload;
      const session = getOrCreateSession(state.sessions, agentId);
      return {
        ...state,
        sessions: { ...state.sessions, [agentId]: { ...session, messages: [], status: 'idle' } },
      };
    }

    case 'TRACK_EVENT': {
      // Ring buffer: append the AnalyticsEvent, cap at 500 by dropping the oldest.
      const events = [...state.events, action.payload];
      return { ...state, events: events.length > 500 ? events.slice(-500) : events };
    }

    case 'ADD_USER_AGENT':
      return { ...state, userAgents: [...state.userAgents, action.payload] };

    case 'ADD_TO_COLLECTION': {
      // Duplicate guard lives here, not just the UI, so a rapid double-click (or any
      // other future call site) can never create two entries for the same agent.
      const alreadyIn = state.collection.some((entry) => entry.agentId === action.payload.agentId);
      if (alreadyIn) return state;
      return { ...state, collection: [...state.collection, action.payload] };
    }

    case 'REMOVE_FROM_COLLECTION': {
      const { agentId } = action.payload;
      return {
        ...state,
        collection: state.collection.filter((entry) => entry.agentId !== agentId),
        // No-op if agentId isn't a user-created agent — asymmetric removal (brief §Fable decisions).
        userAgents: state.userAgents.filter((agent) => agent.id !== agentId),
      };
    }

    default:
      return state;
  }
}

const AppContext = createContext(null);

function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppContext.Provider');
  return ctx;
}

function getAllAgents(state) {
  return [...SEED_AGENTS, ...state.userAgents];
}

// =========================================================================
// ===== UTILITIES =====
// =========================================================================

function formatUsage(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${n}`;
}

function getInitials(name) {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
}

let toastSeq = 0;
function makeToast(message) {
  toastSeq += 1;
  return { id: `toast_${Date.now()}_${toastSeq}`, message };
}

function filterAndSortAgents(agents, filters) {
  const query = filters.query.trim().toLowerCase();

  const filtered = agents.filter((agent) => {
    if (filters.category !== 'all' && agent.category !== filters.category) return false;
    if (filters.tier !== 'all' && agent.priceTier !== filters.tier) return false;
    if (query) {
      const haystack = [agent.name, agent.tagline, ...agent.tags].join(' ').toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'rating':
        return b.rating - a.rating;
      case 'newest':
        return new Date(b.createdAt) - new Date(a.createdAt);
      case 'popular':
      default:
        return b.usage - a.usage;
    }
  });
}

// =========================================================================
// ===== AI (askClaude wrapper + prompt contracts) =====
// =========================================================================

// The ONLY place window.claude.complete() is ever called (architecture §6).
// Returns { ok: true, text } — or { ok: true, data } in json mode — or { ok: false, error }
// (with `unavailable: true` when the AI API doesn't exist in this environment).
const ASK_TIMEOUT_MS = 30000;

// Upfront availability check so UIs can explain missing AI instead of dead-ending on click.
function isClaudeAvailable() {
  return typeof window !== 'undefined' && typeof window.claude?.complete === 'function';
}

async function askClaude(prompt, { json = false } = {}) {
  if (!isClaudeAvailable()) {
    return {
      ok: false,
      unavailable: true,
      error: 'Live AI is not available in this environment right now — please try again later.',
    };
  }
  let timer;
  try {
    // A completion that never settles would strand its caller in a loading state
    // forever — race it against a timeout so every call resolves one way or another.
    const completion = Promise.resolve(window.claude.complete(prompt));
    completion.catch(() => {}); // a late failure after the timeout wins must not become an unhandled rejection
    const raw = await Promise.race([
      completion,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('AETHERNET_TIMEOUT')), ASK_TIMEOUT_MS);
      }),
    ]);
    if (!json) return { ok: true, text: String(raw) };

    // JSON mode: strip code fences, extract the first {...} block, parse defensively.
    const cleaned = String(raw).replace(/```[a-z]*\n?/gi, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end <= start) {
      return { ok: false, error: 'The AI response did not contain a JSON object.' };
    }
    try {
      return { ok: true, data: JSON.parse(cleaned.slice(start, end + 1)) };
    } catch (err) {
      return { ok: false, error: 'The AI response could not be parsed as JSON.' };
    }
  } catch (err) {
    return {
      ok: false,
      error:
        err && err.message === 'AETHERNET_TIMEOUT'
          ? 'The AI request timed out — please try again.'
          : 'The AI request failed — please try again.',
    };
  } finally {
    clearTimeout(timer);
  }
}

// Contract 1 — Sandbox Chat (architecture §6): agent systemPrompt + capability list +
// in-character instruction + the last 12 prior messages as `User:` / `{AgentName}:` lines +
// the new user message. Plain-text response.
function buildSandboxPrompt(agent, priorMessages, newUserMessage) {
  const history = priorMessages
    .slice(-12)
    .map((m) => `${m.role === 'user' ? 'User' : agent.name}: ${m.content}`)
    .join('\n');

  const parts = [
    agent.systemPrompt,
    `Your capabilities: ${agent.capabilities.join(', ')}.`,
    `Stay in character as ${agent.name}. Be concise, helpful, futuristic in tone.`,
  ];
  if (history) parts.push(`Conversation so far:\n${history}`);
  parts.push(`User: ${newUserMessage}\n${agent.name}:`);
  return parts.join('\n\n');
}

// Contract 2 — AI Recommendations on Discover (architecture §6): free-text goal + a compact
// catalog `[{id, name, tagline, tags, priceTier}]` built from getAllAgents (user-created agents
// included). Instruction demands JSON-only, at most 3 entries, ids drawn from the catalog.
function buildRecommendationsPrompt(goal, agents) {
  const catalog = agents.map((a) => ({
    id: a.id,
    name: a.name,
    tagline: a.tagline,
    tags: a.tags,
    priceTier: a.priceTier,
  }));

  return [
    `A user wants to accomplish this goal: "${goal}"`,
    `Agent catalog (JSON): ${JSON.stringify(catalog)}`,
    'Respond ONLY with valid JSON, no other text: ' +
      '{"recommendations": [{"agentId": string, "reason": string}]} — at most 3 entries, ' +
      'ordered best-first. Each "agentId" MUST be one of the ids from the catalog above. Each ' +
      '"reason" is one sentence addressed directly to the user, explaining why that agent fits their goal.',
  ].join('\n\n');
}

// Defensive validation of Contract 2's response (brief deliverable #2): drop any entry whose
// agentId doesn't resolve in the catalog, coerce `reason` to a string (fallback ''), de-duplicate
// by agentId, and cap at 3. Never throws on a malformed reply — zero valid entries is the
// caller's cue to treat the whole call as a failure.
function sanitizeRecommendations(data, agents) {
  const list = data && Array.isArray(data.recommendations) ? data.recommendations : [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (out.length >= 3) break;
    if (!item || typeof item !== 'object') continue;
    const agentId = typeof item.agentId === 'string' ? item.agentId : null;
    if (!agentId || seen.has(agentId)) continue;
    if (!agents.some((a) => a.id === agentId)) continue;
    seen.add(agentId);
    out.push({ agentId, reason: typeof item.reason === 'string' ? item.reason : '' });
  }
  return out;
}

// Contract 3 — Strategic AI Advisor (architecture §6): fixed persona + a one-line collection
// summary (resolved via getAllAgents) + the last 10 prior messages as `User:`/`Advisor:` lines +
// the new user message, ending with an `Advisor:` cue. Plain-text response.
function buildAdvisorPrompt(collectionAgents, priorMessages, newUserMessage) {
  const persona =
    'You are the AetherNet Strategic Advisor, a senior strategist for the AI agent economy. You give ' +
    'pragmatic, high-level guidance on choosing, combining, and building AI agents. You answer in short ' +
    'paragraphs or tight bullet lists, concrete and free of hype.';

  const collectionSummary =
    collectionAgents.length > 0
      ? `The user's current collection: ${collectionAgents.map((a) => `${a.name} (${a.category})`).join(', ')}.`
      : "The user's collection is currently empty.";

  const history = priorMessages
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'User' : 'Advisor'}: ${m.content}`)
    .join('\n');

  const parts = [persona, collectionSummary];
  if (history) parts.push(`Conversation so far:\n${history}`);
  parts.push(`User: ${newUserMessage}\nAdvisor:`);
  return parts.join('\n\n');
}

// =========================================================================
// ===== COMPONENTS =====
// =========================================================================

function Navbar() {
  const { state, dispatch } = useApp();
  const activeIndex = NAV_ITEMS.findIndex((item) => item.id === state.ui.activeView);
  const indicatorWidth = 100 / NAV_ITEMS.length;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 sm:gap-6">
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 shadow-[0_0_20px_rgba(34,211,238,0.4)]">
              <Zap className="h-4 w-4 text-white" aria-hidden="true" />
            </div>
            <span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-lg font-semibold tracking-tight text-transparent">
              AetherNet
            </span>
          </div>

          <nav className="min-w-0 flex-1" aria-label="Primary">
            <div className="relative flex rounded-xl border border-white/10 bg-white/5 p-1">
              <div
                className="absolute bottom-1 top-1 rounded-lg border border-cyan-400/40 bg-gradient-to-r from-cyan-500/30 to-blue-500/30 shadow-[0_0_16px_rgba(34,211,238,0.25)] transition-all duration-200 ease-out"
                style={{ width: `${indicatorWidth}%`, left: `${activeIndex * indicatorWidth}%` }}
                aria-hidden="true"
              />
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === state.ui.activeView;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => dispatch({ type: 'SET_VIEW', payload: item.id })}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={item.label}
                    className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 sm:px-3 sm:text-sm ${
                      isActive ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}

function RatingStars({ rating }) {
  return (
    <span className="flex items-center gap-1 text-amber-300">
      <Star className="h-3.5 w-3.5 fill-amber-300" aria-hidden="true" />
      <span className="font-medium">{rating.toFixed(1)}</span>
    </span>
  );
}

// Shown instead of RatingStars + review count wherever agent.reviews === 0 (card footer, modal header).
function NewChip() {
  return (
    <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
      New
    </span>
  );
}

function GlowButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(34,211,238,0.25)] transition-all duration-200 ease-out hover:shadow-[0_0_32px_rgba(34,211,238,0.4)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function AgentCard({ agent }) {
  const { dispatch } = useApp();
  const accent = ACCENT_STYLES[agent.accent] || ACCENT_STYLES.cyan;
  const tier = TIER_STYLES[agent.priceTier];
  const initials = getInitials(agent.name);

  return (
    <button
      type="button"
      onClick={() => dispatch({ type: 'OPEN_MODAL', payload: { id: agent.id } })}
      aria-label={`Open ${agent.name}`}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 text-left backdrop-blur-xl transition-all duration-200 ease-out hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${accent.glow}`}
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${accent.grad}`} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accent.grad} text-sm font-bold text-slate-950`}
          >
            {initials}
          </div>
          <span
            className={`rounded-full border px-2 py-1 text-[11px] font-semibold uppercase tracking-widest ${tier.classes}`}
          >
            {tier.label}
          </span>
        </div>

        <div>
          <h3 className="text-base font-semibold tracking-tight text-slate-100">{agent.name}</h3>
          <p className="mt-1 text-sm text-slate-400 line-clamp-2">{agent.tagline}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {agent.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-3 text-xs text-slate-400">
          {agent.reviews === 0 ? (
            <NewChip />
          ) : (
            <div className="flex items-center gap-1.5">
              <RatingStars rating={agent.rating} />
              <span className="text-slate-500">({agent.reviews.toLocaleString()})</span>
            </div>
          )}
          <span>{formatUsage(agent.usage)} launches</span>
        </div>
      </div>
    </button>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-slate-900/40 py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <Inbox className="h-6 w-6 text-slate-500" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-200">No agents match your filters</h3>
      <p className="mt-1.5 max-w-sm text-sm text-slate-500">
        Try widening your search, clearing a filter, or picking a different category.
      </p>
    </div>
  );
}

function AgentGrid({ agents }) {
  if (agents.length === 0) return <EmptyState />;
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {agents.map((agent) => (
        <AgentCard key={agent.id} agent={agent} />
      ))}
    </div>
  );
}

function SearchBar() {
  const { state, dispatch } = useApp();
  const [value, setValue] = useState(state.filters.query);

  useEffect(() => {
    const handle = setTimeout(() => {
      dispatch({ type: 'SET_FILTERS', payload: { query: value } });
    }, 250);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search agents by name, tagline, or tag…"
        aria-label="Search agents"
        className="w-full rounded-xl border border-white/10 bg-slate-900/60 py-2.5 pl-10 pr-4 text-sm text-slate-100 backdrop-blur-xl transition-all duration-200 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
      />
    </div>
  );
}

function FilterBar() {
  const { state, dispatch } = useApp();
  const { category, tier, sort } = state.filters;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {['all', ...CATEGORIES].map((cat) => {
          const isActive = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => dispatch({ type: 'SET_FILTERS', payload: { category: cat } })}
              aria-pressed={isActive}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
                isActive
                  ? 'border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200'
              }`}
            >
              {cat === 'all' ? 'All' : cat}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2 sm:ml-auto">
        <select
          value={tier}
          onChange={(e) => dispatch({ type: 'SET_FILTERS', payload: { tier: e.target.value } })}
          aria-label="Filter by tier"
          className="rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
        >
          <option value="all">All tiers</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="enterprise">Enterprise</option>
        </select>

        <select
          value={sort}
          onChange={(e) => dispatch({ type: 'SET_FILTERS', payload: { sort: e.target.value } })}
          aria-label="Sort agents"
          className="rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function HeroStrip({ featuredAgent }) {
  const { dispatch } = useApp();

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/80 to-slate-950/80 p-6 backdrop-blur-xl sm:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" aria-hidden="true" />

      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center">
        <div className="flex-1">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
            Agent Marketplace
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-50 sm:text-4xl">
            Deploy an AI specialist in seconds.
          </h1>
          <p className="mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
            Browse a curated roster of purpose-built agents — writing, research, data, ops, and finance —
            ready to plug into your workflow.
          </p>
        </div>

        {featuredAgent && (
          <button
            type="button"
            onClick={() => dispatch({ type: 'OPEN_MODAL', payload: { id: featuredAgent.id } })}
            aria-label={`Open featured agent ${featuredAgent.name}`}
            className="group relative w-full shrink-0 rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_0_24px_rgba(34,211,238,0.25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 lg:w-80"
          >
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-amber-300/80">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> Featured
            </span>
            <h3 className="mt-2 text-lg font-semibold text-slate-100">{featuredAgent.name}</h3>
            <p className="mt-1 text-sm text-slate-400 line-clamp-2">{featuredAgent.tagline}</p>
          </button>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// ===== AI RECOMMENDATIONS (Discover) =====
// =========================================================================

// Sibling wrapper around AgentCard — the AI's reason renders in its own panel below the card
// rather than inside it, since AgentCard's root is a <button> (no nested interactive elements).
function RecommendationResults({ items, onDismiss }) {
  if (items.length === 0) return null;

  return (
    <div className="mt-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
          Recommended for you
        </span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss recommendations"
          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition-colors duration-200 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {items.map(({ agent, reason }) => (
          <div key={agent.id} className="flex flex-col gap-2.5">
            <AgentCard agent={agent} />
            {reason && (
              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm italic text-slate-300">
                “{reason}”
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function RecommendBar({ goal, setGoal, loading, hint, error, onSubmit }) {
  const aiAvailable = isClaudeAvailable();

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-xl sm:p-5">
      <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
        AI Recommendations
      </span>

      {!aiAvailable && (
        <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3.5 py-2.5 text-sm text-cyan-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <p>AI recommendations aren&apos;t available in this preview.</p>
        </div>
      )}

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="What do you want to get done?"
          aria-label="Describe your goal for AI recommendations"
          disabled={loading}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950/40 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <GlowButton onClick={onSubmit} disabled={loading || !aiAvailable}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          )}
          {loading ? 'Thinking…' : 'Recommend'}
        </GlowButton>
      </div>

      {hint && <p className="mt-2 text-xs text-amber-300">{hint}</p>}

      {error && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <p>{error}</p>
            <button
              type="button"
              onClick={onSubmit}
              className="mt-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-100 transition-colors duration-200 hover:bg-rose-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Discover() {
  const { state } = useApp();
  const allAgents = useMemo(() => getAllAgents(state), [state.userAgents]);
  const filtered = useMemo(() => filterAndSortAgents(allAgents, state.filters), [allAgents, state.filters]);
  const featuredAgent = useMemo(() => allAgents.find((a) => a.featured), [allAgents]);

  // Recommendations are ephemeral local state (brief §Fable decisions) — never in the reducer,
  // never persisted, lost on view switch. Shared by RecommendBar (the input) and the results strip.
  const [goal, setGoal] = useState('');
  const [recommendations, setRecommendations] = useState([]); // [{agentId, reason}]
  const [recLoading, setRecLoading] = useState(false);
  const [recHint, setRecHint] = useState(null);
  const [recError, setRecError] = useState(null);
  const recInFlightRef = useRef(false); // sync guard: never two concurrent Contract 2 calls

  // Dangling entries (e.g. a user-created agent removed after the call ran) are skipped
  // defensively, same pattern as MyCollection's resolution of its entries.
  const recommendationItems = useMemo(
    () =>
      recommendations
        .map((r) => ({ ...r, agent: allAgents.find((a) => a.id === r.agentId) }))
        .filter((item) => item.agent),
    [recommendations, allAgents]
  );

  async function handleRecommend() {
    if (recLoading || recInFlightRef.current) return;
    const text = goal.trim();
    if (!text) {
      // No dead clicks: an empty goal explains itself instead of being silently ignored.
      setRecError(null);
      setRecHint("Tell me what you're trying to get done first.");
      return;
    }
    setRecHint(null);
    setRecError(null);
    recInFlightRef.current = true;
    setRecLoading(true);
    const result = await askClaude(buildRecommendationsPrompt(text, allAgents), { json: true });
    recInFlightRef.current = false;
    setRecLoading(false);
    if (result.ok) {
      const validated = sanitizeRecommendations(result.data, allAgents);
      if (validated.length === 0) {
        setRecError('The AI could not produce any valid recommendations — please try again.');
        return;
      }
      setRecommendations(validated);
    } else {
      setRecError(result.error);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <HeroStrip featuredAgent={featuredAgent} />

      <div className="mt-8">
        <RecommendBar
          goal={goal}
          setGoal={setGoal}
          loading={recLoading}
          hint={recHint}
          error={recError}
          onSubmit={handleRecommend}
        />
        <RecommendationResults items={recommendationItems} onDismiss={() => setRecommendations([])} />
      </div>

      <div className="mt-8 space-y-4">
        <SearchBar />
        <FilterBar />
      </div>

      <div className="mt-8">
        <p className="mb-4 text-xs text-slate-500">
          {filtered.length} agent{filtered.length !== 1 ? 's' : ''} found
        </p>
        <AgentGrid agents={filtered} />
      </div>
    </div>
  );
}

// =========================================================================
// ===== MY COLLECTION =====
// =========================================================================

function CollectionEmptyState() {
  const { dispatch } = useApp();
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-slate-900/40 py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <Bookmark className="h-6 w-6 text-slate-500" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-200">Your collection is empty</h3>
      <p className="mt-1.5 max-w-sm text-sm text-slate-500">
        License an agent from Discover or create your own to see it here.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <GlowButton onClick={() => dispatch({ type: 'SET_VIEW', payload: 'discover' })}>
          <Compass className="h-4 w-4" aria-hidden="true" />
          Browse agents
        </GlowButton>
        <button
          type="button"
          onClick={() => dispatch({ type: 'SET_VIEW', payload: 'create' })}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors duration-200 hover:border-white/20 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Create an agent
        </button>
      </div>
    </div>
  );
}

// Sibling overlay wrapper around AgentCard — never a child, so AgentCard's <button> root
// never nests another interactive element (architecture constraint, brief §Fable decisions).
function CollectionCard({ entry, agent }) {
  const { dispatch } = useApp();
  const isCreated = entry.source === 'created';

  function handleRemove() {
    dispatch({ type: 'REMOVE_FROM_COLLECTION', payload: { agentId: agent.id } });
    dispatch({
      type: 'PUSH_TOAST',
      payload: makeToast(isCreated ? 'Agent deleted' : 'Removed from Collection'),
    });
  }

  return (
    <div className="group relative">
      <AgentCard agent={agent} />
      <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/10 bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-slate-300 backdrop-blur-xl">
        {isCreated ? 'Created' : 'Licensed'}
      </span>
      <button
        type="button"
        onClick={handleRemove}
        aria-label={`Remove ${agent.name} from collection`}
        className="absolute right-3 top-3 rounded-lg border border-white/10 bg-slate-950/80 p-1.5 text-slate-400 backdrop-blur-xl transition-colors duration-200 hover:border-rose-400/40 hover:text-rose-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function MyCollection() {
  const { state } = useApp();
  const allAgents = useMemo(() => getAllAgents(state), [state.userAgents]);

  // Sorted newest-acquired first; entries whose agentId no longer resolves to any
  // agent (dangling) are skipped defensively rather than crashing the grid.
  const entries = useMemo(() => {
    return [...state.collection]
      .sort((a, b) => new Date(b.acquiredAt) - new Date(a.acquiredAt))
      .map((entry) => ({ entry, agent: allAgents.find((a) => a.id === entry.agentId) }))
      .filter((item) => item.agent);
  }, [state.collection, allAgents]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8 flex items-baseline justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-slate-50">My Collection</h2>
        <span className="text-xs text-slate-500">
          {entries.length} agent{entries.length !== 1 ? 's' : ''}
        </span>
      </div>

      {entries.length === 0 ? (
        <CollectionEmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {entries.map(({ entry, agent }) => (
            <CollectionCard key={entry.agentId} entry={entry} agent={agent} />
          ))}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// ===== CREATE AGENT WIZARD =====
// =========================================================================

const WIZARD_STEPS = [
  { n: 1, label: 'Describe' },
  { n: 2, label: 'Details' },
  { n: 3, label: 'Review' },
];

function makeEmptyDraft() {
  return {
    name: '',
    tagline: '',
    description: '',
    category: CATEGORIES[0],
    capabilities: [],
    tags: [],
    priceTier: 'free',
    priceMonthly: 0,
    accent: 'cyan',
    systemPrompt: '',
  };
}

// Step 2 validation (brief deliverable #2): every rule surfaces its own inline message.
function validateDraft(draft) {
  const errors = {};
  if (!draft.name.trim()) errors.name = 'Name is required.';
  if (!draft.tagline.trim()) errors.tagline = 'Tagline is required.';
  else if (draft.tagline.length > 70) errors.tagline = 'Tagline must be 70 characters or fewer.';
  if (!draft.description.trim()) errors.description = 'Description is required.';
  if (draft.capabilities.length < 3 || draft.capabilities.length > 6) {
    errors.capabilities = 'Add 3–6 capabilities.';
  }
  if (draft.tags.length < 2 || draft.tags.length > 5) {
    errors.tags = 'Add 2–5 tags.';
  }
  if (draft.priceTier !== 'free' && (Number(draft.priceMonthly) || 0) < 1) {
    errors.priceMonthly = 'Enter a monthly price for paid tiers.';
  }
  if (!draft.systemPrompt.trim()) errors.systemPrompt = 'System prompt is required.';
  return errors;
}

// Contract 4 — Create Agent Assist (architecture §6): rough description → JSON draft.
function buildCreateAgentPrompt(description) {
  return [
    'A user wants help creating a custom AI agent for a marketplace. Their rough description:',
    `"${description}"`,
    'Respond ONLY with valid JSON, no other text, in exactly this shape:',
    '{"name": string, "tagline": string (<=70 chars), "description": string (2-4 sentences), ' +
      `"category": string (one of ${CATEGORIES.join(', ')}), "capabilities": string[] (3-6 items), ` +
      '"tags": string[] (2-5 lowercase items), "systemPrompt": string (a 2-3 sentence second-person persona)}',
  ].join('\n\n');
}

// Defensive validation of Contract 4's response (brief deliverable #3): never crashes on a
// malformed or prose-wrapped reply. Category falls back, arrays are clamped (never padded —
// Step 2 validation catches anything left too short), everything is coerced to a string.
function sanitizeGeneratedAgent(data) {
  const src = data && typeof data === 'object' ? data : {};
  const toStr = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
  const toArr = (v) => (Array.isArray(v) ? v : []);

  return {
    name: toStr(src.name),
    tagline: toStr(src.tagline).slice(0, 70),
    description: toStr(src.description),
    category: CATEGORIES.includes(src.category) ? src.category : 'Productivity',
    capabilities: toArr(src.capabilities).map(toStr).filter(Boolean).slice(0, 6),
    tags: toArr(src.tags).map((t) => toStr(t).toLowerCase()).filter(Boolean).slice(0, 5),
    systemPrompt: toStr(src.systemPrompt),
  };
}

function WizardSteps({ step }) {
  return (
    <div className="mb-8 flex items-center justify-center">
      {WIZARD_STEPS.map((s, i) => (
        <React.Fragment key={s.n}>
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm font-semibold transition-colors duration-200 ${
                s.n < step
                  ? 'border-cyan-400/40 bg-gradient-to-br from-cyan-500 to-blue-600 text-white'
                  : s.n === step
                  ? 'border-cyan-400/60 bg-cyan-500/10 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.25)]'
                  : 'border-white/10 bg-white/5 text-slate-500'
              }`}
            >
              {s.n < step ? <Check className="h-4 w-4" aria-hidden="true" /> : s.n}
            </div>
            <span
              className={`text-[11px] font-medium uppercase tracking-widest ${
                s.n <= step ? 'text-cyan-300/80' : 'text-slate-500'
              }`}
            >
              {s.label}
            </span>
          </div>
          {i < WIZARD_STEPS.length - 1 && (
            <div
              className={`mx-2 mb-5 h-px w-12 sm:w-20 ${s.n < step ? 'bg-cyan-400/40' : 'bg-white/10'}`}
              aria-hidden="true"
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// Shared chip-list input for capabilities/tags: type + Enter/Add button to append, X to remove.
function ChipInput({ label, helper, values, onAdd, onRemove, placeholder, lowercase, error, inputRef }) {
  const [text, setText] = useState('');

  function commit() {
    const val = lowercase ? text.trim().toLowerCase() : text.trim();
    if (!val || values.includes(val)) {
      setText('');
      return;
    }
    onAdd(val);
    setText('');
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    }
  }

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-300">{label}</label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 p-2">
        {values.map((v) => (
          <span
            key={v}
            className="flex items-center gap-1 rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-1 text-xs text-cyan-200"
          >
            {v}
            <button
              type="button"
              onClick={() => onRemove(v)}
              aria-label={`Remove ${v}`}
              className="rounded-full text-cyan-300/70 transition-colors duration-200 hover:text-cyan-100 focus:outline-none"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <div className="flex flex-1 items-center gap-1.5">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="min-w-[8rem] flex-1 bg-transparent px-1.5 py-1 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={commit}
            aria-label={`Add ${label.toLowerCase()}`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-400 transition-colors duration-200 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className="text-slate-500">{helper}</span>
        {error && <span className="text-rose-300">{error}</span>}
      </div>
    </div>
  );
}

function StepDetails({ draft, setDraft, errors, attemptedNext, capabilitiesInputRef, tagsInputRef }) {
  return (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-300" htmlFor="agent-name">
          Name
        </label>
        <input
          id="agent-name"
          type="text"
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder="e.g. Signal Weaver"
          className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
        />
        {attemptedNext && errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="block text-sm font-medium text-slate-300" htmlFor="agent-tagline">
            Tagline
          </label>
          <span className={`text-xs ${draft.tagline.length > 70 ? 'text-rose-300' : 'text-slate-500'}`}>
            {draft.tagline.length}/70
          </span>
        </div>
        <input
          id="agent-tagline"
          type="text"
          value={draft.tagline}
          onChange={(e) => setDraft((d) => ({ ...d, tagline: e.target.value }))}
          placeholder="A one-line pitch"
          className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
        />
        {attemptedNext && errors.tagline && <p className="mt-1 text-xs text-rose-300">{errors.tagline}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-300" htmlFor="agent-description">
          Description
        </label>
        <textarea
          id="agent-description"
          rows={3}
          value={draft.description}
          onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
          placeholder="What does this agent do, and who is it for?"
          className="w-full resize-none rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
        />
        {attemptedNext && errors.description && <p className="mt-1 text-xs text-rose-300">{errors.description}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-300" htmlFor="agent-category">
          Category
        </label>
        <select
          id="agent-category"
          value={draft.category}
          onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
          className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <ChipInput
        label="Capabilities"
        helper="3–6 capabilities"
        placeholder="Type a capability, press Enter"
        values={draft.capabilities}
        onAdd={(val) => setDraft((d) => ({ ...d, capabilities: [...d.capabilities, val] }))}
        onRemove={(val) => setDraft((d) => ({ ...d, capabilities: d.capabilities.filter((c) => c !== val) }))}
        error={attemptedNext ? errors.capabilities : undefined}
        inputRef={capabilitiesInputRef}
      />

      <ChipInput
        label="Tags"
        helper="2–5 tags"
        placeholder="Type a tag, press Enter"
        lowercase
        values={draft.tags}
        onAdd={(val) => setDraft((d) => ({ ...d, tags: [...d.tags, val] }))}
        onRemove={(val) => setDraft((d) => ({ ...d, tags: d.tags.filter((t) => t !== val) }))}
        error={attemptedNext ? errors.tags : undefined}
        inputRef={tagsInputRef}
      />

      <div>
        <span className="mb-1.5 block text-sm font-medium text-slate-300">Price</span>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {['free', 'pro', 'enterprise'].map((tierId) => {
            const isActive = draft.priceTier === tierId;
            return (
              <button
                key={tierId}
                type="button"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    priceTier: tierId,
                    priceMonthly: tierId === 'free' ? 0 : d.priceMonthly,
                  }))
                }
                aria-pressed={isActive}
                className={`rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
                  isActive
                    ? 'border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20'
                }`}
              >
                {TIER_STYLES[tierId].label}
              </button>
            );
          })}
        </div>
        {draft.priceTier !== 'free' && (
          <div className="mt-2.5">
            <label className="mb-1.5 block text-xs text-slate-500" htmlFor="agent-price">
              Monthly price (USD)
            </label>
            <input
              id="agent-price"
              type="number"
              min={0}
              value={draft.priceMonthly}
              onChange={(e) => setDraft((d) => ({ ...d, priceMonthly: e.target.value }))}
              className="w-full max-w-[10rem] rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
            />
            {attemptedNext && errors.priceMonthly && (
              <p className="mt-1 text-xs text-rose-300">{errors.priceMonthly}</p>
            )}
          </div>
        )}
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium text-slate-300">Accent color</span>
        <div className="flex flex-wrap gap-2.5">
          {Object.keys(ACCENT_STYLES).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, accent: key }))}
              aria-label={`Use ${key} accent`}
              aria-pressed={draft.accent === key}
              className={`h-8 w-8 rounded-full bg-gradient-to-br ${ACCENT_STYLES[key].grad} transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
                draft.accent === key ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-slate-950' : 'opacity-70 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-300" htmlFor="agent-system-prompt">
          System Prompt
        </label>
        <textarea
          id="agent-system-prompt"
          rows={4}
          value={draft.systemPrompt}
          onChange={(e) => setDraft((d) => ({ ...d, systemPrompt: e.target.value }))}
          placeholder="You are…"
          className="w-full resize-none rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
        />
        <p className="mt-1 text-xs text-slate-500">This is the persona your agent uses in the Sandbox.</p>
        {attemptedNext && errors.systemPrompt && <p className="mt-1 text-xs text-rose-300">{errors.systemPrompt}</p>}
      </div>
    </div>
  );
}

function CreateAgent() {
  const { dispatch } = useApp();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState(makeEmptyDraft);
  const [aiDescription, setAiDescription] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState(null);
  const genInFlightRef = useRef(false); // sync guard: never two concurrent Contract 4 calls
  const genTokenRef = useRef(0); // invalidates in-flight generations when the user moves on
  // Attempted-based validation display (brief deliverable #2): Step 2 starts error-free;
  // clicking Next while invalid reveals errors, which then live-update as the user types.
  const [attemptedNext, setAttemptedNext] = useState(false);
  const capabilitiesInputRef = useRef(null);
  const tagsInputRef = useRef(null);

  const aiAvailable = isClaudeAvailable();
  const errors = validateDraft(draft);
  const isValid = Object.keys(errors).length === 0;

  // Order matches the Step 2 form's field order, so the first *visible* invalid field gets focus.
  const FIELD_FOCUS_ORDER = ['name', 'tagline', 'description', 'capabilities', 'tags', 'priceMonthly', 'systemPrompt'];
  const FIELD_ID = {
    name: 'agent-name',
    tagline: 'agent-tagline',
    description: 'agent-description',
    priceMonthly: 'agent-price',
    systemPrompt: 'agent-system-prompt',
  };

  function focusFirstInvalidField() {
    const key = FIELD_FOCUS_ORDER.find((k) => errors[k]);
    if (!key) return;
    if (key === 'capabilities') {
      capabilitiesInputRef.current?.focus();
    } else if (key === 'tags') {
      tagsInputRef.current?.focus();
    } else {
      document.getElementById(FIELD_ID[key])?.focus();
    }
  }

  function handleNext() {
    if (!isValid) {
      setAttemptedNext(true);
      focusFirstInvalidField();
      return;
    }
    setStep(3);
  }

  async function handleGenerate() {
    if (generating || genInFlightRef.current) return;
    const text = aiDescription.trim();
    if (!text) {
      // No dead clicks: an empty description explains itself instead of being silently ignored.
      setGenError('Add a short description above first — or use "Start from scratch" below.');
      return;
    }
    const token = ++genTokenRef.current;
    genInFlightRef.current = true;
    setGenerating(true);
    setGenError(null);
    const result = await askClaude(buildCreateAgentPrompt(text), { json: true });
    // Stale response: the user started from scratch while this call was in flight (which
    // bumped the token and already cleared the loading state) — discard it rather than
    // overwriting their manual entries.
    if (token !== genTokenRef.current) return;
    genInFlightRef.current = false;
    setGenerating(false);
    if (result.ok) {
      setDraft((d) => ({ ...d, ...sanitizeGeneratedAgent(result.data) }));
      setStep(2);
    } else {
      setGenError(result.error);
    }
  }

  function handleStartFromScratch() {
    // Invalidate any in-flight generation so its late response can't clobber manual input.
    genTokenRef.current += 1;
    genInFlightRef.current = false;
    setGenerating(false);
    setGenError(null);
    setDraft(makeEmptyDraft());
    setAttemptedNext(false);
    setStep(2);
  }

  function handleCreate() {
    if (!isValid) return;
    const now = new Date();
    const agent = {
      id: 'agt_u_' + Date.now(),
      name: draft.name.trim(),
      tagline: draft.tagline.trim(),
      description: draft.description.trim(),
      category: draft.category,
      capabilities: draft.capabilities,
      tags: draft.tags,
      priceTier: draft.priceTier,
      priceMonthly: draft.priceTier === 'free' ? 0 : Number(draft.priceMonthly) || 0,
      rating: 0,
      reviews: 0,
      usage: 0,
      systemPrompt: draft.systemPrompt.trim(),
      accent: draft.accent,
      featured: false,
      createdBy: 'user',
      createdAt: now.toISOString().slice(0, 10),
    };
    dispatch({ type: 'ADD_USER_AGENT', payload: agent });
    dispatch({
      type: 'ADD_TO_COLLECTION',
      payload: { agentId: agent.id, acquiredAt: now.toISOString(), source: 'created' },
    });
    dispatch({ type: 'TRACK_EVENT', payload: { type: 'create', agentId: agent.id, ts: Date.now() } });
    dispatch({ type: 'PUSH_TOAST', payload: makeToast('Agent created') });
    dispatch({ type: 'SET_VIEW', payload: 'collection' });
    setDraft(makeEmptyDraft());
    setAiDescription('');
    setAttemptedNext(false);
    setStep(1);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <WizardSteps step={step} />

      {step === 1 && (
        <div className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl sm:p-8">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Describe the agent you want…</h2>
            <p className="mt-1 text-sm text-slate-400">
              Give a rough idea and let AI draft the details, or skip straight to a blank form.
            </p>
          </div>

          {!aiAvailable && (
            <div className="flex items-start gap-2.5 rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3.5 py-2.5 text-sm text-cyan-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
              <p>
                AI assist is currently unavailable in this preview. You can still create your agent
                manually — use <span className="font-semibold">Start from scratch</span> below.
              </p>
            </div>
          )}

          <textarea
            rows={5}
            value={aiDescription}
            onChange={(e) => setAiDescription(e.target.value)}
            placeholder="e.g. An agent that helps freelancers write client proposals and track follow-ups…"
            disabled={generating}
            className="w-full resize-none rounded-xl border border-white/10 bg-slate-950/40 px-3.5 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 disabled:opacity-60"
          />

          {genError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <p>{genError}</p>
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="mt-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-100 transition-colors duration-200 hover:bg-rose-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <GlowButton onClick={handleGenerate} disabled={generating || !aiAvailable} className="flex-1">
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              {generating ? 'Generating…' : 'Generate with AI'}
            </GlowButton>
            <button
              type="button"
              onClick={handleStartFromScratch}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors duration-200 hover:border-white/20 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
            >
              Start from scratch
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl sm:p-8">
          <StepDetails
            draft={draft}
            setDraft={setDraft}
            errors={errors}
            attemptedNext={attemptedNext}
            capabilitiesInputRef={capabilitiesInputRef}
            tagsInputRef={tagsInputRef}
          />
          <div className="flex justify-between border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors duration-200 hover:border-white/20 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
            >
              Back
            </button>
            <GlowButton onClick={handleNext}>
              Next
            </GlowButton>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-xl sm:p-8">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Review &amp; Create</h2>
            <p className="mt-1 text-sm text-slate-400">Here&apos;s how your agent will appear.</p>
          </div>

          <div className="pointer-events-none max-w-sm" aria-hidden="true">
            <AgentCard
              agent={{
                id: 'agt_preview',
                name: draft.name,
                tagline: draft.tagline,
                description: draft.description,
                category: draft.category,
                capabilities: draft.capabilities,
                tags: draft.tags,
                priceTier: draft.priceTier,
                priceMonthly: draft.priceTier === 'free' ? 0 : Number(draft.priceMonthly) || 0,
                rating: 0,
                reviews: 0,
                usage: 0,
                systemPrompt: draft.systemPrompt,
                accent: draft.accent,
                featured: false,
                createdBy: 'user',
                createdAt: new Date().toISOString().slice(0, 10),
              }}
            />
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
              System Prompt
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{draft.systemPrompt}</p>
          </div>

          <div className="flex justify-between border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors duration-200 hover:border-white/20 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
            >
              Back
            </button>
            <GlowButton onClick={handleCreate} disabled={!isValid}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Create Agent
            </GlowButton>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// ===== AGENT MODAL + SANDBOX =====
// =========================================================================

// Export filename helper (brief deliverable #3): lowercase, hyphenated, ASCII-safe.
function slugify(name) {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'agent'
  );
}

function AgentOverviewTab({ agent }) {
  const { state, dispatch } = useApp();
  const price = agent.priceMonthly === 0 ? 'Free' : `$${agent.priceMonthly}/mo`;
  const stats = [
    { label: 'Price', value: price },
    { label: 'Usage', value: `${formatUsage(agent.usage)} launches` },
    { label: 'Released', value: agent.createdAt },
  ];
  const inCollection = state.collection.some((entry) => entry.agentId === agent.id);

  function handleAddToCollection() {
    // Reducer holds the duplicate guard, but skip the dispatch anyway once inert.
    if (inCollection) return;
    dispatch({
      type: 'ADD_TO_COLLECTION',
      payload: { agentId: agent.id, acquiredAt: new Date().toISOString(), source: 'licensed' },
    });
    dispatch({ type: 'TRACK_EVENT', payload: { type: 'license', agentId: agent.id, ts: Date.now() } });
    dispatch({ type: 'PUSH_TOAST', payload: makeToast('Added to Collection') });
  }

  // Definition-only export (brief deliverable #3) — no internal ids/ratings/usage/createdAt.
  // Clipboard first; Blob-download fallback if the clipboard API throws or is unavailable;
  // a final toast if both fail. Every branch is caught — never an unhandled rejection.
  async function handleExport() {
    const json = JSON.stringify(
      {
        aethernet_export: 1,
        name: agent.name,
        tagline: agent.tagline,
        description: agent.description,
        category: agent.category,
        capabilities: agent.capabilities,
        tags: agent.tags,
        priceTier: agent.priceTier,
        priceMonthly: agent.priceMonthly,
        systemPrompt: agent.systemPrompt,
        accent: agent.accent,
      },
      null,
      2
    );
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(json);
      dispatch({ type: 'PUSH_TOAST', payload: makeToast('Agent config copied to clipboard') });
    } catch (err) {
      try {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${slugify(agent.name)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        dispatch({ type: 'PUSH_TOAST', payload: makeToast('Agent config downloaded') });
      } catch (err2) {
        dispatch({ type: 'PUSH_TOAST', payload: makeToast('Export failed — please try again.') });
      }
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-slate-300">{agent.description}</p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
              {stat.label}
            </div>
            <div className="mt-1 text-sm font-medium text-slate-200">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {agent.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <GlowButton
          onClick={() => dispatch({ type: 'SET_MODAL_TAB', payload: 'sandbox' })}
          className="flex-1"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Launch Sandbox
        </GlowButton>

        {inCollection ? (
          <button
            type="button"
            disabled
            aria-label="Already in your collection"
            className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-300"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            In Collection ✓
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAddToCollection}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 backdrop-blur-xl transition-colors duration-200 hover:border-white/20 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            Add to Collection
          </button>
        )}

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-400 backdrop-blur-xl transition-colors duration-200 hover:border-white/20 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export
        </button>
      </div>
    </div>
  );
}

function AgentCapabilitiesTab({ agent }) {
  const accent = ACCENT_STYLES[agent.accent] || ACCENT_STYLES.cyan;

  return (
    <div className="space-y-2.5">
      {agent.capabilities.map((capability) => (
        <div
          key={capability}
          className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${accent.grad}`}
          >
            <Check className="h-3.5 w-3.5 text-slate-950" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium text-slate-200">{capability}</span>
        </div>
      ))}
    </div>
  );
}

function Sandbox({ agent }) {
  const { state, dispatch } = useApp();
  const session = state.sessions[agent.id];
  const messages = session ? session.messages : [];
  const status = session ? session.status : 'idle';
  const accent = ACCENT_STYLES[agent.accent] || ACCENT_STYLES.cyan;

  const [draft, setDraft] = useState('');
  const [errorText, setErrorText] = useState(null);
  const inFlightRef = useRef(false); // sync guard: never two complete() calls for one session
  const launchTrackedRef = useRef(false);
  const scrollRef = useRef(null);

  // First reveal of the Sandbox for a fresh session: create the session (so tab
  // revisits don't re-fire) and track the launch exactly once.
  useEffect(() => {
    if (launchTrackedRef.current) return;
    launchTrackedRef.current = true;
    if (!state.sessions[agent.id]) {
      dispatch({ type: 'SANDBOX_SET_STATUS', payload: { agentId: agent.id, status: 'idle' } });
      dispatch({ type: 'TRACK_EVENT', payload: { type: 'sandbox_launch', agentId: agent.id, ts: Date.now() } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the newest message (or thinking/error bubble) in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, status]);

  async function runCompletion(priorMessages, userText) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setErrorText(null);
    dispatch({ type: 'SANDBOX_SET_STATUS', payload: { agentId: agent.id, status: 'thinking' } });
    const result = await askClaude(buildSandboxPrompt(agent, priorMessages, userText));
    if (result.ok) {
      dispatch({
        type: 'SANDBOX_PUSH_MESSAGE',
        payload: { agentId: agent.id, message: { role: 'agent', content: result.text.trim(), ts: Date.now() } },
      });
      dispatch({ type: 'SANDBOX_SET_STATUS', payload: { agentId: agent.id, status: 'idle' } });
    } else {
      setErrorText(result.error);
      dispatch({ type: 'SANDBOX_SET_STATUS', payload: { agentId: agent.id, status: 'error' } });
    }
    inFlightRef.current = false;
  }

  function handleSend(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || status === 'thinking' || inFlightRef.current) return;
    setDraft('');
    // `messages` is the pre-send snapshot; the new message travels separately so
    // the Contract 1 history never contains it twice.
    dispatch({
      type: 'SANDBOX_PUSH_MESSAGE',
      payload: { agentId: agent.id, message: { role: 'user', content: text, ts: Date.now() } },
    });
    dispatch({ type: 'TRACK_EVENT', payload: { type: 'message', agentId: agent.id, ts: Date.now() } });
    runCompletion(messages, text);
  }

  // Retry re-runs the call for the last user message WITHOUT pushing it again.
  function handleRetry() {
    if (status === 'thinking' || inFlightRef.current) return;
    const lastUserIndex = messages.map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) return;
    runCompletion(messages.slice(0, lastUserIndex), messages[lastUserIndex].content);
  }

  function handleReset() {
    dispatch({ type: 'SANDBOX_RESET', payload: { agentId: agent.id } });
    setErrorText(null);
    dispatch({ type: 'PUSH_TOAST', payload: makeToast('Conversation reset') });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col p-5 sm:p-6">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
          Live Sandbox
        </span>
        <button
          type="button"
          onClick={handleReset}
          disabled={status === 'thinking'}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-400 transition-colors duration-200 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset conversation
        </button>
      </div>

      <div
        ref={scrollRef}
        className="min-h-[220px] flex-1 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/40 p-4"
      >
        {messages.length === 0 && status !== 'thinking' && (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${accent.grad} text-sm font-bold text-slate-950`}
            >
              {getInitials(agent.name)}
            </div>
            <p className="max-w-sm text-sm text-slate-300">
              You&apos;re chatting with{' '}
              <span className="font-semibold text-slate-100">{agent.name}</span> — {agent.tagline}
            </p>
            <p className="text-xs text-slate-500">Send a message below to start the session.</p>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={`${message.ts}-${index}`}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed ${
                message.role === 'user'
                  ? 'rounded-br-sm border-cyan-400/20 bg-cyan-500/15 text-slate-100'
                  : 'rounded-bl-sm border-white/10 bg-white/5 text-slate-200'
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {status === 'thinking' && (
          <div className="flex justify-start">
            <div
              className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-white/10 bg-white/5 px-4 py-3"
              role="status"
              aria-label={`${agent.name} is thinking`}
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p>{errorText || 'Something went wrong reaching the agent.'}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-100 transition-colors duration-200 hover:bg-rose-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="mt-3 flex shrink-0 gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message ${agent.name}…`}
          aria-label={`Message ${agent.name}`}
          disabled={status === 'thinking'}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-100 transition-all duration-200 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={status === 'thinking' || !draft.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_24px_rgba(34,211,238,0.25)] transition-all duration-200 hover:shadow-[0_0_32px_rgba(34,211,238,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

function AgentModalDialog({ agent }) {
  const { state, dispatch } = useApp();
  const { modalTab } = state.ui;
  const accent = ACCENT_STYLES[agent.accent] || ACCENT_STYLES.cyan;
  const tier = TIER_STYLES[agent.priceTier];
  const panelRef = useRef(null);
  const tabWidth = 100 / MODAL_TABS.length;
  const activeTabIndex = Math.max(0, MODAL_TABS.findIndex((tab) => tab.id === modalTab));

  // Track a view exactly once per open — the dialog mounts fresh on every open.
  useEffect(() => {
    dispatch({ type: 'TRACK_EVENT', payload: { type: 'view', agentId: agent.id, ts: Date.now() } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent.id]);

  // Escape closes; body scroll locks; focus moves into the dialog; Tab/Shift+Tab loop within it;
  // and on unmount, focus returns to whatever had it before the dialog opened. All three close
  // paths (X, backdrop, Escape) unmount this component, so the single cleanup below covers them.
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const FOCUSABLE_SELECTOR =
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        dispatch({ type: 'CLOSE_MODAL' });
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (panelRef.current) panelRef.current.focus();
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) dispatch({ type: 'CLOSE_MODAL' });
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${agent.name} details`}
        tabIndex={-1}
        className={`flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/90 backdrop-blur-xl focus:outline-none ${accent.panelGlow}`}
      >
        <div className="flex shrink-0 items-start gap-4 border-b border-white/10 p-5 sm:p-6">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${accent.grad} text-lg font-bold text-slate-950`}
          >
            {getInitials(agent.name)}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
              {agent.category}
            </span>
            <h2 className="mt-0.5 truncate text-xl font-semibold tracking-tight text-slate-50">{agent.name}</h2>
            <p className="mt-1 text-sm text-slate-400">{agent.tagline}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest ${tier.classes}`}
              >
                {tier.label}
              </span>
              {agent.reviews === 0 ? (
                <NewChip />
              ) : (
                <span className="flex items-center gap-1.5">
                  <RatingStars rating={agent.rating} />
                  <span className="text-slate-500">({agent.reviews.toLocaleString()} reviews)</span>
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => dispatch({ type: 'CLOSE_MODAL' })}
            aria-label="Close dialog"
            className="shrink-0 rounded-lg border border-white/10 bg-white/5 p-2 text-slate-400 transition-colors duration-200 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="shrink-0 px-5 pt-4 sm:px-6">
          <div
            className="relative flex rounded-xl border border-white/10 bg-white/5 p-1"
            role="tablist"
            aria-label="Agent details"
          >
            <div
              className="absolute bottom-1 top-1 rounded-lg border border-cyan-400/40 bg-gradient-to-r from-cyan-500/30 to-blue-500/30 shadow-[0_0_16px_rgba(34,211,238,0.25)] transition-all duration-200 ease-out"
              style={{ width: `${tabWidth}%`, left: `${activeTabIndex * tabWidth}%` }}
              aria-hidden="true"
            />
            {MODAL_TABS.map((tab) => {
              const isActive = tab.id === modalTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => dispatch({ type: 'SET_MODAL_TAB', payload: tab.id })}
                  className={`relative z-10 flex-1 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 sm:px-3 sm:text-sm ${
                    isActive ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          {modalTab === 'overview' && (
            <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
              <AgentOverviewTab agent={agent} />
            </div>
          )}
          {modalTab === 'capabilities' && (
            <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
              <AgentCapabilitiesTab agent={agent} />
            </div>
          )}
          {modalTab === 'sandbox' && <Sandbox agent={agent} />}
        </div>
      </div>
    </div>
  );
}

function AgentModal() {
  const { state } = useApp();
  const { modalAgentId } = state.ui;
  const agent = useMemo(
    () => (modalAgentId ? getAllAgents(state).find((a) => a.id === modalAgentId) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modalAgentId, state.userAgents]
  );

  if (!agent) return null;
  return <AgentModalDialog agent={agent} />;
}

// =========================================================================
// ===== STRATEGIC ADVISOR =====
// =========================================================================

const ADVISOR_STARTERS = [
  'Which agents should I combine into a content pipeline?',
  'How do I evaluate whether an agent is worth licensing?',
  "What's a good first custom agent for a solo founder?",
];

function Advisor() {
  const { state, dispatch } = useApp();
  const session = state.sessions[ADVISOR_SESSION_ID];
  const messages = session ? session.messages : [];
  const status = session ? session.status : 'idle';
  const aiAvailable = isClaudeAvailable();

  const allAgents = useMemo(() => getAllAgents(state), [state.userAgents]);
  // Resolved the same defensive way as MyCollection: dangling entries are skipped, never crash.
  const collectionAgents = useMemo(
    () => state.collection.map((entry) => allAgents.find((a) => a.id === entry.agentId)).filter(Boolean),
    [state.collection, allAgents]
  );

  const [draft, setDraft] = useState('');
  const [errorText, setErrorText] = useState(null);
  const [sendHint, setSendHint] = useState(null);
  const inFlightRef = useRef(false); // sync guard: never two complete() calls for this session
  const scrollRef = useRef(null);

  // Keep the newest message (or thinking/error bubble) in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, status]);

  async function runCompletion(priorMessages, userText) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setErrorText(null);
    dispatch({ type: 'SANDBOX_SET_STATUS', payload: { agentId: ADVISOR_SESSION_ID, status: 'thinking' } });
    const result = await askClaude(buildAdvisorPrompt(collectionAgents, priorMessages, userText));
    if (result.ok) {
      dispatch({
        type: 'SANDBOX_PUSH_MESSAGE',
        payload: {
          agentId: ADVISOR_SESSION_ID,
          message: { role: 'agent', content: result.text.trim(), ts: Date.now() },
        },
      });
      dispatch({ type: 'SANDBOX_SET_STATUS', payload: { agentId: ADVISOR_SESSION_ID, status: 'idle' } });
    } else {
      setErrorText(result.error);
      dispatch({ type: 'SANDBOX_SET_STATUS', payload: { agentId: ADVISOR_SESSION_ID, status: 'error' } });
    }
    inFlightRef.current = false;
  }

  // Shared by the input row and the starter chips. No dead clicks: an empty/whitespace-only
  // message explains itself with an inline hint instead of being silently ignored.
  function sendMessage(text) {
    if (status === 'thinking' || inFlightRef.current) return;
    const trimmed = text.trim();
    if (!trimmed) {
      setSendHint('Type a message first.');
      return;
    }
    setSendHint(null);
    setDraft('');
    // `messages` is the pre-send snapshot; the new message travels separately so the Contract 3
    // history never contains it twice.
    dispatch({
      type: 'SANDBOX_PUSH_MESSAGE',
      payload: { agentId: ADVISOR_SESSION_ID, message: { role: 'user', content: trimmed, ts: Date.now() } },
    });
    dispatch({ type: 'TRACK_EVENT', payload: { type: 'message', agentId: ADVISOR_SESSION_ID, ts: Date.now() } });
    runCompletion(messages, trimmed);
  }

  function handleSend(e) {
    e.preventDefault();
    sendMessage(draft);
  }

  // Retry re-runs the call for the last user message WITHOUT pushing it again.
  function handleRetry() {
    if (status === 'thinking' || inFlightRef.current) return;
    const lastUserIndex = messages.map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) return;
    runCompletion(messages.slice(0, lastUserIndex), messages[lastUserIndex].content);
  }

  function handleReset() {
    dispatch({ type: 'SANDBOX_RESET', payload: { agentId: ADVISOR_SESSION_ID } });
    setErrorText(null);
    setSendHint(null);
    dispatch({ type: 'PUSH_TOAST', payload: makeToast('Conversation reset') });
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
            Strategic Advisor
          </span>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-50">AI Advisor</h2>
          <p className="mt-1 text-sm text-slate-400">High-level guidance on building with AI agents</p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={status === 'thinking'}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-400 transition-colors duration-200 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset conversation
        </button>
      </div>

      {!aiAvailable && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3.5 py-2.5 text-sm text-cyan-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <p>The Strategic Advisor isn&apos;t available in this preview.</p>
        </div>
      )}

      <div
        ref={scrollRef}
        className="min-h-[320px] flex-1 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/40 p-4"
      >
        {messages.length === 0 && status !== 'thinking' && (
          <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500">
              <Bot className="h-5 w-5 text-slate-950" aria-hidden="true" />
            </div>
            <p className="max-w-sm text-sm text-slate-300">
              Ask about choosing, combining, or building AI agents — the Advisor gives pragmatic,
              high-level guidance.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {ADVISOR_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => sendMessage(starter)}
                  disabled={!aiAvailable}
                  className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-slate-300 transition-colors duration-200 hover:border-cyan-400/30 hover:text-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={`${message.ts}-${index}`}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed ${
                message.role === 'user'
                  ? 'rounded-br-sm border-cyan-400/20 bg-cyan-500/15 text-slate-100'
                  : 'rounded-bl-sm border-white/10 bg-white/5 text-slate-200'
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {status === 'thinking' && (
          <div className="flex justify-start">
            <div
              className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-white/10 bg-white/5 px-4 py-3"
              role="status"
              aria-label="Advisor is thinking"
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p>{errorText || 'Something went wrong reaching the Advisor.'}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-100 transition-colors duration-200 hover:bg-rose-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="mt-3 flex shrink-0 gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask the Advisor…"
          aria-label="Message the Advisor"
          disabled={status === 'thinking' || !aiAvailable}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-sm text-slate-100 transition-all duration-200 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={status === 'thinking' || !aiAvailable}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_24px_rgba(34,211,238,0.25)] transition-all duration-200 hover:shadow-[0_0_32px_rgba(34,211,238,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      {sendHint && <p className="mt-1.5 text-xs text-amber-300">{sendHint}</p>}
    </div>
  );
}

// =========================================================================
// ===== ANALYTICS =====
// =========================================================================

// Friendly labels for the five emitted AnalyticsEvent types (architecture §3.4).
// 'remix' is deliberately absent — the brief: it's never emitted, so it's excluded
// entirely rather than shown as a permanent zero.
const EVENT_TYPE_LABELS = {
  view: 'Agent views',
  sandbox_launch: 'Sandbox launches',
  message: 'Messages',
  license: 'Licenses',
  create: 'Agents created',
};

const EVENT_TYPE_ORDER = ['view', 'sandbox_launch', 'message', 'license', 'create'];

// Resolves an agentId to a display name for per-agent breakdowns — never a raw internal
// id. The Advisor's reserved pseudo-id (ADVISOR_SESSION_ID) gets its own label; an agentId
// that no longer resolves via getAllAgents (a deleted user-created agent) reads as
// "Removed agent" rather than crashing or leaking the id.
function resolveAgentName(agentId, allAgents) {
  if (agentId === ADVISOR_SESSION_ID) return 'Strategic Advisor';
  const agent = allAgents.find((a) => a.id === agentId);
  return agent ? agent.name : 'Removed agent';
}

// {view, sandbox_launch, message, license, create} counts. Anything outside that set
// (i.e. a stray 'remix') is silently ignored rather than counted.
function countEventsByType(events) {
  const counts = { view: 0, sandbox_launch: 0, message: 0, license: 0, create: 0 };
  events.forEach((event) => {
    if (event.type in counts) counts[event.type] += 1;
  });
  return counts;
}

// Last `days` local days ending today, zero-filled so every day is present even
// without events — the activity-over-time chart never has holes.
function bucketEventsByDay(events, days = 14) {
  const startOfDay = (d) => {
    const copy = new Date(d);
    copy.setHours(0, 0, 0, 0);
    return copy;
  };
  const today = startOfDay(new Date());

  const buckets = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    buckets.push({
      key: day.getTime(),
      label: day.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      count: 0,
    });
  }

  const firstKey = buckets[0].key;
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  events.forEach((event) => {
    const dayKey = startOfDay(new Date(event.ts)).getTime();
    if (dayKey < firstKey) return; // outside the window
    const bucket = byKey.get(dayKey);
    if (bucket) bucket.count += 1;
  });

  return buckets.map(({ label, count }) => ({ label, count }));
}

// Top-N agents ranked by event count, desc; name resolution per resolveAgentName above.
function topEngagedAgents(events, allAgents, n = 5) {
  const counts = new Map();
  events.forEach((event) => {
    counts.set(event.agentId, (counts.get(event.agentId) || 0) + 1);
  });
  return [...counts.entries()]
    .map(([id, count]) => ({ id, name: resolveAgentName(id, allAgents), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

// Shared glass tooltip shell (brief: never Recharts' default white tooltip). `render`
// receives (label, value) for the hovered point and returns the tooltip's inner markup —
// callers own their own copy/formatting, this owns only the chrome.
function GlassTooltip({ active, payload, label, render }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/95 px-3.5 py-2.5 text-xs shadow-[0_0_24px_rgba(34,211,238,0.15)] backdrop-blur-xl">
      {render(label, payload[0].value)}
    </div>
  );
}

// Custom Y-axis tick for the two horizontal bar charts: truncates long labels with an
// ellipsis instead of letting SVG text overflow the axis's reserved width. `maxChars` is
// tuned per chart to its YAxis `width` — Chart B's fixed friendly labels (max 17 chars,
// "Sandbox launches") fit under the default and are never truncated; Chart A's arbitrary
// (possibly user-created) agent names pass a tighter limit to match a narrower axis.
function CategoryAxisTick({ x, y, payload, maxChars = 20 }) {
  const value = String(payload.value);
  const label = value.length > maxChars ? `${value.slice(0, maxChars - 1)}…` : value;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fill="#64748b" fontSize={11}>
      {label}
    </text>
  );
}

// Styled empty state shared by the three real-data visuals (Chart B, Chart C, Panel D)
// when state.events is empty — a fresh browser with nothing recorded yet.
function ChartEmptyState({ height = 300 }) {
  return (
    <div
      style={{ height }}
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 text-center"
    >
      <Inbox className="h-6 w-6 text-slate-600" aria-hidden="true" />
      <p className="max-w-xs text-sm text-slate-500">No activity yet — explore some agents and come back.</p>
    </div>
  );
}

// Glass panel shell shared by all four Analytics visuals: uppercase micro-label + a
// quiet one-line description of which data source feeds the panel (brief: be honest
// about simulated vs. real).
function AnalyticsPanel({ label, description, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 backdrop-blur-xl">
      <div className="mb-4">
        <div className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">{label}</div>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      {children}
    </div>
  );
}

function StatTile({ label, value, context }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-xl sm:p-5">
      <div className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">{label}</div>
      <div className="mt-2 text-3xl font-bold text-slate-50">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{context}</div>
    </div>
  );
}

// Chart A — simulated marketplace data, always populated (SEED_AGENTS ships with real
// usage numbers), so this visual never needs an empty state.
function MarketplaceChart({ allAgents }) {
  const data = useMemo(
    () =>
      [...allAgents]
        .sort((a, b) => b.usage - a.usage)
        .slice(0, 7)
        .map((agent) => ({ name: agent.name, usage: agent.usage })),
    [allAgents]
  );

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 0 }}>
        <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
        <XAxis
          type="number"
          tickFormatter={formatUsage}
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 11 }}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={108}
          interval={0}
          axisLine={false}
          tickLine={false}
          tick={<CategoryAxisTick maxChars={14} />}
        />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          content={(props) => (
            <GlassTooltip
              {...props}
              render={(label, value) => (
                <>
                  <div className="font-semibold text-slate-100">{label}</div>
                  <div className="mt-0.5 text-slate-400">{formatUsage(value)} launches</div>
                </>
              )}
            />
          )}
        />
        <Bar dataKey="usage" fill="#22d3ee" fillOpacity={0.85} radius={[0, 4, 4, 0]} barSize={16}>
          <LabelList dataKey="usage" position="right" formatter={formatUsage} fill="#cbd5e1" fontSize={11} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// Chart B — real data: all five emitted event types, always present (zero counts
// included) so the row layout never shifts as usage grows.
function ActivityTypeChart({ events }) {
  const data = useMemo(() => {
    const counts = countEventsByType(events);
    return EVENT_TYPE_ORDER.map((type) => ({ name: EVENT_TYPE_LABELS[type], count: counts[type] }));
  }, [events]);

  if (events.length === 0) return <ChartEmptyState />;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
        <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
        <XAxis
          type="number"
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 11 }}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={132}
          interval={0}
          axisLine={false}
          tickLine={false}
          tick={<CategoryAxisTick />}
        />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          content={(props) => (
            <GlassTooltip
              {...props}
              render={(label, value) => (
                <>
                  <div className="font-semibold text-slate-100">{label}</div>
                  <div className="mt-0.5 text-slate-400">
                    {value} event{value === 1 ? '' : 's'}
                  </div>
                </>
              )}
            />
          )}
        />
        <Bar dataKey="count" fill="#22d3ee" fillOpacity={0.85} radius={[0, 4, 4, 0]} barSize={16} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// Chart C — real data, full width: 14 zero-filled local-day buckets.
function ActivityTimelineChart({ events }) {
  const data = useMemo(() => bucketEventsByDay(events, 14), [events]);

  if (events.length === 0) return <ChartEmptyState />;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
        <defs>
          <linearGradient id="analyticsTimelineFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 11 }}
          interval="preserveStartEnd"
        />
        <YAxis
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 11 }}
          width={28}
        />
        <Tooltip
          cursor={{ stroke: 'rgba(255,255,255,0.12)' }}
          content={(props) => (
            <GlassTooltip
              {...props}
              render={(label, value) => (
                <div className="font-medium text-slate-100">
                  {label} — {value} event{value === 1 ? '' : 's'}
                </div>
              )}
            />
          )}
        />
        <Area
          type="monotone"
          dataKey="count"
          stroke="#22d3ee"
          strokeWidth={2}
          fill="url(#analyticsTimelineFill)"
          dot={false}
          activeDot={{ r: 4, fill: '#22d3ee', stroke: '#0f172a', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// Panel D — real data: not a Recharts chart, a ranked list with plain-div proportion bars.
function EngagedAgentsPanel({ events, allAgents }) {
  const ranked = useMemo(() => topEngagedAgents(events, allAgents, 5), [events, allAgents]);

  if (events.length === 0) return <ChartEmptyState height={220} />;

  const maxCount = ranked[0].count;

  return (
    <div className="space-y-4">
      {ranked.map((agent, index) => (
        <div key={agent.id}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[11px] font-semibold text-slate-400">
                {index + 1}
              </span>
              <span className="truncate font-medium text-slate-200">{agent.name}</span>
            </div>
            <span className="shrink-0 text-slate-400">{agent.count}</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/5">
            <div
              className="h-1.5 rounded-full bg-cyan-400/80"
              style={{ width: `${(agent.count / maxCount) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Analytics() {
  const { state } = useApp();
  const allAgents = useMemo(() => getAllAgents(state), [state.userAgents]);

  const activityCounts = useMemo(() => countEventsByType(state.events), [state.events]);

  // Unique agentIds among 'view' events only — a message or license on an agent the
  // user never "viewed" (shouldn't happen, but not assumed) doesn't count as exploration.
  const agentsExplored = useMemo(() => {
    const viewed = new Set();
    state.events.forEach((event) => {
      if (event.type === 'view') viewed.add(event.agentId);
    });
    return viewed.size;
  }, [state.events]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300/70">
          Analytics
        </span>
        <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-50">Dashboard</h2>
        <p className="mt-1 text-sm text-slate-400">
          Marketplace trends alongside your own activity, all in one view.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Total activity"
          value={state.events.length.toLocaleString()}
          context="events this session and before"
        />
        <StatTile
          label="Messages sent"
          value={activityCounts.message.toLocaleString()}
          context="sandbox + advisor"
        />
        <StatTile
          label="Agents explored"
          value={agentsExplored.toLocaleString()}
          context="unique agents viewed"
        />
        <StatTile
          label="In collection"
          value={state.collection.length.toLocaleString()}
          context={`${state.userAgents.length} created by you`}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AnalyticsPanel label="Marketplace favorites" description="Simulated marketplace data">
          <div aria-label="Bar chart of the seven most popular agents by launches">
            <MarketplaceChart allAgents={allAgents} />
          </div>
        </AnalyticsPanel>
        <AnalyticsPanel label="Your activity by type" description="From your local activity">
          <div aria-label="Bar chart of your activity counts by event type">
            <ActivityTypeChart events={state.events} />
          </div>
        </AnalyticsPanel>
      </div>

      <div className="mt-6">
        <AnalyticsPanel label="Activity over time" description="From your local activity, last 14 days">
          <div aria-label="Area chart of your activity over the last 14 days">
            <ActivityTimelineChart events={state.events} />
          </div>
        </AnalyticsPanel>
      </div>

      <div className="mt-6">
        <AnalyticsPanel label="Most engaged agents" description="From your local activity">
          <div aria-label="Ranked list of your most engaged agents">
            <EngagedAgentsPanel events={state.events} allAgents={allAgents} />
          </div>
        </AnalyticsPanel>
      </div>
    </div>
  );
}

// =========================================================================
// ===== TOASTS =====
// =========================================================================

function Toast({ toast }) {
  const { dispatch } = useApp();

  useEffect(() => {
    const handle = setTimeout(() => {
      dispatch({ type: 'DISMISS_TOAST', payload: { id: toast.id } });
    }, 3500);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id]);

  return (
    <div
      role="status"
      className="aethernet-toast flex items-center gap-3 rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-slate-200 shadow-[0_0_24px_rgba(34,211,238,0.15)] backdrop-blur-xl"
    >
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={() => dispatch({ type: 'DISMISS_TOAST', payload: { id: toast.id } })}
        aria-label="Dismiss notification"
        className="rounded-md p-0.5 text-slate-500 transition-colors duration-200 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function ToastStack() {
  const { state } = useApp();
  if (state.ui.toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2">
      {state.ui.toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
}

// =========================================================================
// ===== APP =====
// =========================================================================

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Hydrate once on mount — never throws, always falls back to a clean state.
  useEffect(() => {
    let payload = { userAgents: [], collection: [], events: [] };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schema === 1) {
          payload = {
            userAgents: Array.isArray(parsed.userAgents) ? parsed.userAgents : [],
            collection: Array.isArray(parsed.collection) ? parsed.collection : [],
            events: Array.isArray(parsed.events) ? parsed.events : [],
          };
        }
      }
    } catch (err) {
      // Corrupted JSON or storage unavailable — fall back to the clean default.
    }
    dispatch({ type: 'HYDRATE', payload });
  }, []);

  // Debounced persistence of the persisted slices only (never `ui` or `sessions`).
  useEffect(() => {
    const handle = setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            schema: 1,
            userAgents: state.userAgents,
            collection: state.collection,
            events: state.events,
          })
        );
      } catch (err) {
        // Storage unavailable or full — silently skip this write.
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [state.userAgents, state.collection, state.events]);

  const activeView = state.ui.activeView;

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <div className="min-h-screen bg-[#05070d] text-slate-100 selection:bg-cyan-500/30">
        <style>{`
          @keyframes aethernetToastIn {
            from { transform: translateY(8px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          .aethernet-toast {
            animation: aethernetToastIn 200ms ease-out;
          }
          @media (prefers-reduced-motion: reduce) {
            .aethernet-toast { animation: none; }
          }
        `}</style>
        <Navbar />
        <main>
          {activeView === 'discover' && <Discover />}
          {activeView === 'collection' && <MyCollection />}
          {activeView === 'create' && <CreateAgent />}
          {activeView === 'analytics' && <Analytics />}
          {activeView === 'advisor' && <Advisor />}
        </main>
        <AgentModal />
        <ToastStack />
      </div>
    </AppContext.Provider>
  );
}
