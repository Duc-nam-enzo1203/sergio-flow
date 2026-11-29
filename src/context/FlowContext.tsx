"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActiveView,
  ApiKeysConfig,
  CalendarEvent,
  DragPayload,
  EmailThread,
  GitHubRepo,
  GoogleAccountLink,
  KanbanTask,
  MCPServer,
  Project,
  ProjectCrawledData,
  ProjectStage,
  ProjectType,
  Quote,
  RepoCategory,
  UserProfile,
} from "@/types/flow";
import { STAGE_LABELS, createDefaultSopTemplate } from "@/data/mock-data";
import type { CrawlWebsiteResult } from "@/app/api/crawl-website/route";

export interface IslandNotice {
  id: string;
  title: string;
  detail: string;
  tone: "blue" | "emerald" | "indigo" | "orange";
  actionLabel?: string;
  onAction?: () => void;
}

interface PersistedWorkspaceData {
  projects: Project[];
  tasks: KanbanTask[];
  events: CalendarEvent[];
  emails: EmailThread[];
  repos: GitHubRepo[];
  repoCategories: RepoCategory[];
  quotes: Quote[];
  mcps: MCPServer[];
  googleAccounts: GoogleAccountLink[];
  apiKeys: ApiKeysConfig;
}

const USERS_KEY = "sergio-flow-users-v1";
const SESSION_KEY = "sergio-flow-session-v1";
const workspaceKey = (userId: string) => `sergio-flow-data-${userId}`;

function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return `h_${Math.abs(hash)}`;
}

interface FlowContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;

  // Auth
  authReady: boolean;
  currentUser: UserProfile | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (name: string, email: string, password: string) => { ok: boolean; error?: string };
  requestPasswordReset: (email: string) => { ok: boolean; code?: string; error?: string };
  resetPassword: (email: string, newPassword: string) => { ok: boolean; error?: string };
  loginWithGoogle: (email: string, name: string) => void;
  logout: () => void;

  // Navigation & focus
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  focusedProjectId: string | null;
  toggleFocusProject: (id: string) => void;
  clearFocus: () => void;

  // Data
  projects: Project[];
  tasks: KanbanTask[];
  events: CalendarEvent[];
  emails: EmailThread[];
  repos: GitHubRepo[];
  repoCategories: RepoCategory[];
  trendingRepos: GitHubRepo[];
  trendingLoading: boolean;
  trendingUpdatedAt: string | null;
  quotes: Quote[];
  mcps: MCPServer[];
  googleAccounts: GoogleAccountLink[];
  apiKeys: ApiKeysConfig;

  // Modals
  spotlightOpen: boolean;
  setSpotlightOpen: (open: boolean) => void;
  previewQuoteId: string | null;
  setPreviewQuoteId: (id: string | null) => void;

  // Drag & drop
  dragPayload: DragPayload | null;
  setDragPayload: (payload: DragPayload | null) => void;
  hoveredDropZone: string | null;
  setHoveredDropZone: (zone: string | null) => void;
  handleDropOnTarget: (target: string, payload?: DragPayload) => void;

  // Island
  islandNotice: IslandNotice | null;
  dismissIslandNotice: () => void;
  pushIslandNotice: (notice: Omit<IslandNotice, "id">) => void;
  aiProcessing: boolean;

  // Live API & AI Actions
  saveApiKeys: (keys: ApiKeysConfig) => void;
  crawlWebsite: (url: string) => Promise<{ ok: boolean; data?: CrawlWebsiteResult; error?: string }>;
  refreshWeeklyTrending: (language?: string) => Promise<void>;

  // Google OAuth & Live Sync
  googleConfigured: boolean;
  googleRedirectUri: string;
  googleSyncing: boolean;
  refreshGoogleStatus: () => Promise<void>;
  syncGoogleCalendar: () => Promise<void>;
  syncGoogleGmail: () => Promise<void>;
  disconnectGoogleAccount: (email: string) => Promise<void>;

  // CRUD Mutations
  addProject: (input: {
    name: string;
    projectType: ProjectType;
    client: string;
    clientContact?: string;
    startDate?: string;
    deadline: string;
    budgetVnd: number;
    depositVnd?: number;
    domain?: string;
    stagingUrl?: string;
    hostingProvider?: string;
    techStack?: string;
    figmaUrl?: string;
    repoUrl?: string;
    driveFolderUrl?: string;
    notes?: string;
    crawledData?: ProjectCrawledData;
  }) => string;
  updateProject: (
    projectId: string,
    patch: Partial<Omit<Project, "id" | "sopChecklist" | "linkedRepoIds" | "linkedEmailIds">>
  ) => void;
  deleteProject: (projectId: string) => void;
  toggleSopItem: (projectId: string, sopId: string) => void;
  addSopItem: (projectId: string, label: string, stage: ProjectStage) => void;
  advanceProjectStage: (projectId: string, stage: ProjectStage) => void;
  addTask: (projectId: string, title: string, estimateHours: number) => void;
  moveTaskStatus: (taskId: string, status: KanbanTask["status"]) => void;
  deleteTask: (taskId: string) => void;

  addRepo: (input: {
    fullName: string;
    url: string;
    language: string;
    aiSummaryVi: string;
    useCaseVi: string;
    tags: string[];
    categoryIds?: string[];
    isTrending: boolean;
  }) => void;
  toggleSaveRepo: (repoId: string) => void;
  toggleFavoriteTrendingRepo: (repo: GitHubRepo, categoryId?: string) => void;
  addRepoCategory: (name: string) => string;
  deleteRepoCategory: (categoryId: string) => void;
  toggleRepoCategory: (repoId: string, categoryId: string) => void;
  linkRepoToProject: (repoId: string, projectId: string) => void;

  addEmail: (input: {
    subject: string;
    sender: string;
    senderEmail: string;
    accountEmail: string;
    aiSummary: string;
    projectId?: string;
  }) => void;
  createQuickMeet: (
    title: string,
    startTime: string,
    endTime: string,
    type: CalendarEvent["type"],
    projectId?: string,
    accountEmail?: string,
    date?: string
  ) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  clearLocalEvents: () => void;
  addGoogleAccount: (email: string, label: string) => void;

  addQuote: (input: {
    title: string;
    client: string;
    projectId: string;
    validUntil: string;
    discountPercent: number;
  }) => string;
  generateQuoteFromProject: (projectId: string) => string | null;
  addQuoteItem: (
    quoteId: string,
    name: string,
    description: string,
    hours: number,
    rateVnd: number,
    repoId?: string
  ) => void;
  deleteQuoteItem: (quoteId: string, itemId: string) => void;
  deleteQuote: (quoteId: string) => void;
  updateQuoteStatus: (quoteId: string, status: Quote["status"]) => void;

  addMcpServer: (input: {
    name: string;
    transport: "stdio" | "sse";
    endpointOrCmd: string;
    description: string;
  }) => void;
  toggleMcpServer: (mcpId: string) => void;
}

const FlowContext = createContext<FlowContextValue | null>(null);

export function FlowProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>("home");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<KanbanTask[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [emails, setEmails] = useState<EmailThread[]>([]);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [repoCategories, setRepoCategories] = useState<RepoCategory[]>([]);
  const [trendingRepos, setTrendingRepos] = useState<GitHubRepo[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [trendingUpdatedAt, setTrendingUpdatedAt] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [mcps, setMcps] = useState<MCPServer[]>([]);
  const [googleAccounts, setGoogleAccounts] = useState<GoogleAccountLink[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeysConfig>({
    firecrawlApiKey: "",
    geminiApiKey: "",
  });

  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [previewQuoteId, setPreviewQuoteId] = useState<string | null>(null);

  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [hoveredDropZone, setHoveredDropZone] = useState<string | null>(null);

  const [islandNotice, setIslandNotice] = useState<IslandNotice | null>(null);
  const [aiProcessing, setAiProcessing] = useState(false);

  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [googleRedirectUri, setGoogleRedirectUri] = useState(
    "http://localhost:3000/api/google/callback"
  );
  const [googleSyncing, setGoogleSyncing] = useState(false);

  // Load auth session on mount
  useEffect(() => {
    try {
      const savedSession = localStorage.getItem(SESSION_KEY);
      if (savedSession) {
        const user: UserProfile = JSON.parse(savedSession);
        setCurrentUser(user);
      }
    } catch {
      // ignore
    } finally {
      setAuthReady(true);
    }
  }, []);

  // Load workspace data per user
  useEffect(() => {
    if (!currentUser) {
      setProjects([]);
      setTasks([]);
      setEvents([]);
      setEmails([]);
      setRepos([]);
      setRepoCategories([]);
      setQuotes([]);
      setMcps([]);
      setGoogleAccounts([]);
      setApiKeys({ firecrawlApiKey: "", geminiApiKey: "" });
      setSelectedProjectId(null);
      setFocusedProjectId(null);
      return;
    }
    try {
      const raw = localStorage.getItem(workspaceKey(currentUser.id));
      if (raw) {
        const data: PersistedWorkspaceData = JSON.parse(raw);
        setProjects(data.projects ?? []);
        setTasks(data.tasks ?? []);
        setEvents(data.events ?? []);
        setEmails(data.emails ?? []);
        setRepos(
          (data.repos ?? []).map((r) => ({
            ...r,
            categoryIds: r.categoryIds ?? [],
          }))
        );
        setRepoCategories(data.repoCategories ?? []);
        setQuotes(data.quotes ?? []);
        setMcps(data.mcps ?? []);
        setGoogleAccounts(data.googleAccounts ?? []);
        setApiKeys(data.apiKeys ?? { firecrawlApiKey: "", geminiApiKey: "" });
      } else {
        setGoogleAccounts([
          {
            id: "acc-owner",
            email: currentUser.email,
            label: "Tài khoản chính",
            color: "bg-blue-500",
          },
        ]);
      }
    } catch {
      // ignore
    }
  }, [currentUser]);

  // Persist workspace data
  useEffect(() => {
    if (!currentUser) return;
    const payload: PersistedWorkspaceData = {
      projects,
      tasks,
      events,
      emails,
      repos,
      repoCategories,
      quotes,
      mcps,
      googleAccounts,
      apiKeys,
    };
    try {
      localStorage.setItem(workspaceKey(currentUser.id), JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    currentUser,
    projects,
    tasks,
    events,
    emails,
    repos,
    repoCategories,
    quotes,
    mcps,
    googleAccounts,
    apiKeys,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (currentUser) setSpotlightOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSpotlightOpen(false);
        setPreviewQuoteId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentUser]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const pushIslandNotice = useCallback((notice: Omit<IslandNotice, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setIslandNotice({ ...notice, id });
  }, []);

  const dismissIslandNotice = useCallback(() => setIslandNotice(null), []);

  useEffect(() => {
    if (!islandNotice) return;
    const timer = setTimeout(() => setIslandNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [islandNotice]);

  // Fetch Weekly GitHub Trending automatically
  const refreshWeeklyTrending = useCallback(async (language = "") => {
    setTrendingLoading(true);
    try {
      const qs = new URLSearchParams({ since: "weekly" });
      if (language) qs.set("language", language);
      const res = await fetch(`/api/github-trending?${qs.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const mapped: GitHubRepo[] = (json.repos || []).map(
          (r: {
            id: string;
            owner: string;
            name: string;
            fullName: string;
            description: string;
            language: string;
            stars: number;
            starsThisWeek: number;
            url: string;
          }) => ({
            id: r.id,
            owner: r.owner,
            name: r.name,
            fullName: r.fullName,
            stars: r.stars,
            starsToday: r.starsThisWeek,
            language: r.language,
            url: r.url,
            aiSummaryVi: r.description,
            useCaseVi: "GitHub Trending tuần này",
            tags: [r.language].filter(Boolean),
            categoryIds: [],
            isTrending: true,
            saved: false,
          })
        );
        setTrendingRepos(mapped);
        setTrendingUpdatedAt(json.updatedAt || new Date().toISOString());
      }
    } catch {
      // ignore network error
    } finally {
      setTrendingLoading(false);
    }
  }, []);

  const syncGoogleCalendar = useCallback(async () => {
    setGoogleSyncing(true);
    try {
      const res = await fetch("/api/google/calendar", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.connected && Array.isArray(data.events)) {
        const syncedEvents: CalendarEvent[] = data.events;
        setEvents((prev) => {
          const localOnly = prev.filter((e) => !e.isGoogleSynced);
          return [...syncedEvents, ...localOnly];
        });
      }
    } catch {
      // ignore
    } finally {
      setGoogleSyncing(false);
    }
  }, []);

  const syncGoogleGmail = useCallback(async () => {
    setGoogleSyncing(true);
    try {
      const res = await fetch("/api/google/gmail", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.connected && Array.isArray(data.emails)) {
        const syncedEmails: EmailThread[] = data.emails;
        setEmails((prev) => {
          const localOnly = prev.filter((m) => !m.isGoogleSynced);
          return [...syncedEmails, ...localOnly];
        });
      }
    } catch {
      // ignore
    } finally {
      setGoogleSyncing(false);
    }
  }, []);

  const refreshGoogleStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/google/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setGoogleConfigured(Boolean(data.configured));
      if (data.redirectUri) setGoogleRedirectUri(String(data.redirectUri));

      const oauthAccounts: {
        email: string;
        name: string;
        picture?: string;
      }[] = Array.isArray(data.accounts) ? data.accounts : [];

      if (oauthAccounts.length > 0) {
        const colors = [
          "bg-blue-500",
          "bg-emerald-500",
          "bg-violet-500",
          "bg-orange-500",
        ];
        setGoogleAccounts((prev) => {
          const oauthMap = new Map(
            oauthAccounts.map((a) => [a.email.toLowerCase(), a])
          );
          const merged = prev.map((acc) => {
            const match = oauthMap.get(acc.email.toLowerCase());
            return match
              ? { ...acc, connected: true, picture: match.picture }
              : { ...acc, connected: false };
          });
          oauthAccounts.forEach((oa, idx) => {
            if (
              !merged.some(
                (m) => m.email.toLowerCase() === oa.email.toLowerCase()
              )
            ) {
              merged.unshift({
                id: `acc_oauth_${oa.email}`,
                email: oa.email,
                label: oa.name || "Google OAuth",
                color: colors[(merged.length + idx) % colors.length],
                connected: true,
                picture: oa.picture,
              });
            }
          });
          return merged;
        });

        await Promise.all([syncGoogleCalendar(), syncGoogleGmail()]);
      } else {
        setGoogleAccounts((prev) =>
          prev.map((acc) => ({ ...acc, connected: false }))
        );
      }
    } catch {
      // ignore
    }
  }, [syncGoogleCalendar, syncGoogleGmail]);

  const disconnectGoogleAccount = useCallback(
    async (email: string) => {
      try {
        await fetch("/api/google/disconnect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        setGoogleAccounts((prev) =>
          prev.map((a) =>
            a.email.toLowerCase() === email.toLowerCase()
              ? { ...a, connected: false }
              : a
          )
        );
        setEvents((prev) =>
          prev.filter(
            (e) =>
              !(
                e.isGoogleSynced &&
                e.accountEmail.toLowerCase() === email.toLowerCase()
              )
          )
        );
        setEmails((prev) =>
          prev.filter(
            (m) =>
              !(
                m.isGoogleSynced &&
                m.accountEmail.toLowerCase() === email.toLowerCase()
              )
          )
        );
        pushIslandNotice({
          title: "Đã ngắt kết nối Google",
          detail: email,
          tone: "blue",
        });
      } catch {
        // ignore
      }
    },
    [pushIslandNotice]
  );

  useEffect(() => {
    if (currentUser) {
      refreshWeeklyTrending();
      refreshGoogleStatus();
    }
  }, [currentUser, refreshWeeklyTrending, refreshGoogleStatus]);

  // Handle OAuth callback query params (?google_connected=... or ?google_error=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const connectedEmail = params.get("google_connected");
    const googleError = params.get("google_error");
    const targetView = params.get("view") as ActiveView | null;

    if (!connectedEmail && !googleError) return;

    if (targetView) setActiveView(targetView);

    if (connectedEmail) {
      pushIslandNotice({
        title: "Đã ủy quyền Google thành công",
        detail: `${connectedEmail} · Đã bật Calendar, Meet & Gmail`,
        tone: "emerald",
      });
      refreshGoogleStatus();
    } else if (googleError) {
      pushIslandNotice({
        title: "Chưa thể kết nối Google",
        detail:
          googleError === "missing_config"
            ? "Thiếu GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trong .env.local"
            : `Lỗi OAuth: ${googleError}`,
        tone: "orange",
      });
      setActiveView("calendar");
    }

    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, "", cleanUrl);
  }, [pushIslandNotice, refreshGoogleStatus]);

  const saveApiKeys = useCallback(
    (keys: ApiKeysConfig) => {
      setApiKeys(keys);
      pushIslandNotice({
        title: "Đã lưu cấu hình API Keys",
        detail: "Firecrawl & Gemini đã sẵn sàng dùng khi crawl website",
        tone: "emerald",
      });
    },
    [pushIslandNotice]
  );

  const crawlWebsite = useCallback(
    async (url: string) => {
      setAiProcessing(true);
      try {
        const res = await fetch("/api/crawl-website", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url,
            firecrawlApiKey: apiKeys.firecrawlApiKey,
            geminiApiKey: apiKeys.geminiApiKey,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          pushIslandNotice({
            title: "Không thể crawl website",
            detail: data?.error || "Vui lòng kiểm tra lại URL",
            tone: "orange",
          });
          return { ok: false, error: data?.error || "Lỗi crawl website" };
        }
        pushIslandNotice({
          title: `Đã crawl ${data.domain}`,
          detail: `Nguồn: ${data.source} · Phát hiện ${data.detectedFeatures?.length || 0} hạng mục báo giá`,
          tone: "emerald",
        });
        return { ok: true, data: data as CrawlWebsiteResult };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Lỗi mạng";
        return { ok: false, error: message };
      } finally {
        setAiProcessing(false);
      }
    },
    [apiKeys.firecrawlApiKey, apiKeys.geminiApiKey, pushIslandNotice]
  );

  // Auth Helpers
  const readUsers = (): UserProfile[] => {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };
  const writeUsers = (users: UserProfile[]) => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  };

  const register = useCallback(
    (name: string, email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      if (!name.trim() || !normalized || password.length < 6) {
        return {
          ok: false,
          error: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu từ 6 ký tự.",
        };
      }
      const users = readUsers();
      if (users.some((u) => u.email === normalized)) {
        return { ok: false, error: "Email này đã được đăng ký tài khoản." };
      }
      const newUser: UserProfile = {
        id: `usr_${Date.now()}`,
        name: name.trim(),
        email: normalized,
        passwordHash: simpleHash(password),
        createdAt: new Date().toISOString(),
      };
      writeUsers([...users, newUser]);
      localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
      setCurrentUser(newUser);
      setActiveView("home");
      return { ok: true };
    },
    []
  );

  const login = useCallback((email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const users = readUsers();
    const found = users.find((u) => u.email === normalized);
    if (!found || found.passwordHash !== simpleHash(password)) {
      return { ok: false, error: "Email hoặc mật khẩu không chính xác." };
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(found));
    setCurrentUser(found);
    setActiveView("home");
    return { ok: true };
  }, []);

  const requestPasswordReset = useCallback((email: string) => {
    const normalized = email.trim().toLowerCase();
    const users = readUsers();
    const found = users.find((u) => u.email === normalized);
    if (!found) {
      return { ok: false, error: "Không tìm thấy tài khoản với email này." };
    }
    return { ok: true, code: String(Math.floor(100000 + Math.random() * 900000)) };
  }, []);

  const resetPassword = useCallback((email: string, newPassword: string) => {
    if (newPassword.length < 6) {
      return { ok: false, error: "Mật khẩu mới cần ít nhất 6 ký tự." };
    }
    const normalized = email.trim().toLowerCase();
    const users = readUsers();
    writeUsers(
      users.map((u) =>
        u.email === normalized
          ? { ...u, passwordHash: simpleHash(newPassword) }
          : u
      )
    );
    return { ok: true };
  }, []);

  const loginWithGoogle = useCallback((email: string, name: string) => {
    const normalized = email.trim().toLowerCase();
    const users = readUsers();
    let user = users.find((u) => u.email === normalized);
    if (!user) {
      user = {
        id: `usr_g_${Date.now()}`,
        name: name.trim() || normalized.split("@")[0],
        email: normalized,
        passwordHash: simpleHash(`google_${Date.now()}`),
        createdAt: new Date().toISOString(),
      };
      writeUsers([...users, user]);
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    setCurrentUser(user);
    setActiveView("home");
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
    setSpotlightOpen(false);
    setPreviewQuoteId(null);
    setActiveView("home");
  }, []);

  // Focus & Selection
  const toggleFocusProject = useCallback((id: string) => {
    setFocusedProjectId((prev) => (prev === id ? null : id));
  }, []);

  const clearFocus = useCallback(() => setFocusedProjectId(null), []);

  // Project CRUD
  const addProject = useCallback(
    (input: {
      name: string;
      projectType: ProjectType;
      client: string;
      clientContact?: string;
      startDate?: string;
      deadline: string;
      budgetVnd: number;
      depositVnd?: number;
      domain?: string;
      stagingUrl?: string;
      hostingProvider?: string;
      techStack?: string;
      figmaUrl?: string;
      repoUrl?: string;
      driveFolderUrl?: string;
      notes?: string;
      crawledData?: ProjectCrawledData;
    }) => {
      const id = `proj_${Date.now()}`;
      const accents: Project["accent"][] = ["blue", "indigo", "emerald", "orange"];
      const newProj: Project = {
        id,
        name: input.name.trim(),
        projectType: input.projectType || "website",
        client: input.client.trim() || "Cá nhân",
        clientContact: input.clientContact?.trim() || "",
        stage: "survey",
        accent: accents[projects.length % accents.length],
        startDate: input.startDate || "",
        deadline: input.deadline || "Chưa đặt hạn",
        budgetVnd: Number(input.budgetVnd) || 0,
        depositVnd: Number(input.depositVnd) || 0,
        domain: input.domain?.trim() || "",
        stagingUrl: input.stagingUrl?.trim() || "",
        hostingProvider: input.hostingProvider?.trim() || "",
        techStack: input.techStack?.trim() || "",
        figmaUrl: input.figmaUrl?.trim() || "",
        repoUrl: input.repoUrl?.trim() || "",
        driveFolderUrl: input.driveFolderUrl?.trim() || "",
        notes: input.notes?.trim() || "",
        crawledData: input.crawledData,
        sopChecklist: createDefaultSopTemplate(id),
        linkedRepoIds: [],
        linkedEmailIds: [],
      };
      setProjects((prev) => [newProj, ...prev]);
      pushIslandNotice({
        title: "Đã tạo dự án mới",
        detail: newProj.domain ? `${newProj.name} · ${newProj.domain}` : newProj.name,
        tone: "emerald",
      });
      return id;
    },
    [projects.length, pushIslandNotice]
  );

  const updateProject = useCallback(
    (
      projectId: string,
      patch: Partial<Omit<Project, "id" | "sopChecklist" | "linkedRepoIds" | "linkedEmailIds">>
    ) => {
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, ...patch } : p))
      );
      pushIslandNotice({
        title: "Đã cập nhật dự án",
        detail: patch.name || "Thông tin đã được lưu",
        tone: "blue",
      });
    },
    [pushIslandNotice]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setTasks((prev) => prev.filter((t) => t.projectId !== projectId));
      if (focusedProjectId === projectId) setFocusedProjectId(null);
      if (selectedProjectId === projectId) setSelectedProjectId(null);
    },
    [focusedProjectId, selectedProjectId]
  );

  const toggleSopItem = useCallback((projectId: string, sopId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              sopChecklist: p.sopChecklist.map((s) =>
                s.id === sopId ? { ...s, done: !s.done } : s
              ),
            }
      )
    );
  }, []);

  const addSopItem = useCallback(
    (projectId: string, label: string, stage: ProjectStage) => {
      if (!label.trim()) return;
      setProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                sopChecklist: [
                  ...p.sopChecklist,
                  {
                    id: `sop_${Date.now()}`,
                    label: label.trim(),
                    done: false,
                    stage,
                  },
                ],
              }
        )
      );
    },
    []
  );

  const advanceProjectStage = useCallback(
    (projectId: string, stage: ProjectStage) => {
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, stage } : p))
      );
      pushIslandNotice({
        title: "Cập nhật giai đoạn",
        detail: `Đã chuyển sang ${STAGE_LABELS[stage]}`,
        tone: "blue",
      });
    },
    [pushIslandNotice]
  );

  const addTask = useCallback(
    (projectId: string, title: string, estimateHours: number) => {
      if (!title.trim()) return;
      setTasks((prev) => [
        {
          id: `task_${Date.now()}`,
          title: title.trim(),
          status: "todo",
          estimateHours: Number(estimateHours) || 1,
          projectId,
        },
        ...prev,
      ]);
    },
    []
  );

  const moveTaskStatus = useCallback(
    (taskId: string, status: KanbanTask["status"]) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status } : t))
      );
    },
    []
  );

  const deleteTask = useCallback((taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }, []);

  // Repo & Custom Categories
  const addRepoCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      const id = `cat_${Date.now()}`;
      if (!trimmed) return "";
      setRepoCategories((prev) => [...prev, { id, name: trimmed }]);
      pushIslandNotice({
        title: "Đã tạo danh mục Repo",
        detail: trimmed,
        tone: "blue",
      });
      return id;
    },
    [pushIslandNotice]
  );

  const deleteRepoCategory = useCallback((categoryId: string) => {
    setRepoCategories((prev) => prev.filter((c) => c.id !== categoryId));
    setRepos((prev) =>
      prev.map((r) => ({
        ...r,
        categoryIds: r.categoryIds.filter((id) => id !== categoryId),
      }))
    );
  }, []);

  const toggleRepoCategory = useCallback((repoId: string, categoryId: string) => {
    setRepos((prev) =>
      prev.map((r) => {
        if (r.id !== repoId) return r;
        const exists = r.categoryIds.includes(categoryId);
        return {
          ...r,
          categoryIds: exists
            ? r.categoryIds.filter((c) => c !== categoryId)
            : [...r.categoryIds, categoryId],
        };
      })
    );
  }, []);

  const addRepo = useCallback(
    (input: {
      fullName: string;
      url: string;
      language: string;
      aiSummaryVi: string;
      useCaseVi: string;
      tags: string[];
      categoryIds?: string[];
      isTrending: boolean;
    }) => {
      const cleanName = input.fullName.trim().replace(/^https?:\/\/github\.com\//, "");
      const [owner = "github", name = cleanName] = cleanName.split("/");
      const newRepo: GitHubRepo = {
        id: `repo_${Date.now()}`,
        owner,
        name,
        fullName: cleanName.includes("/") ? cleanName : `${owner}/${name}`,
        stars: 0,
        starsToday: 0,
        language: input.language.trim() || "TypeScript",
        url: input.url.trim() || `https://github.com/${cleanName}`,
        aiSummaryVi: input.aiSummaryVi.trim() || "Đã lưu vào kho yêu thích.",
        useCaseVi: input.useCaseVi.trim() || "Áp dụng cho các dự án phù hợp.",
        tags: input.tags.length ? input.tags : ["Repo"],
        categoryIds: input.categoryIds ?? [],
        isTrending: input.isTrending,
        saved: true,
      };
      setRepos((prev) => [newRepo, ...prev]);
      pushIslandNotice({
        title: "Đã lưu Repo mới",
        detail: newRepo.fullName,
        tone: "emerald",
      });
    },
    [pushIslandNotice]
  );

  const toggleSaveRepo = useCallback((repoId: string) => {
    setRepos((prev) =>
      prev.map((r) => (r.id === repoId ? { ...r, saved: !r.saved } : r))
    );
  }, []);

  const toggleFavoriteTrendingRepo = useCallback(
    (repo: GitHubRepo, categoryId?: string) => {
      setRepos((prev) => {
        const existing = prev.find((r) => r.fullName === repo.fullName);
        if (existing) {
          if (categoryId) {
            const hasCat = existing.categoryIds.includes(categoryId);
            return prev.map((r) =>
              r.id === existing.id
                ? {
                    ...r,
                    saved: true,
                    categoryIds: hasCat
                      ? r.categoryIds
                      : [...r.categoryIds, categoryId],
                  }
                : r
            );
          }
          pushIslandNotice({
            title: "Đã bỏ yêu thích Repo",
            detail: repo.fullName,
            tone: "blue",
          });
          return prev.filter((r) => r.id !== existing.id);
        }
        const savedCopy: GitHubRepo = {
          ...repo,
          saved: true,
          categoryIds: categoryId ? [categoryId] : [],
        };
        pushIslandNotice({
          title: "Đã thả tim & lưu Repo",
          detail: repo.fullName,
          tone: "emerald",
        });
        return [savedCopy, ...prev];
      });
    },
    [pushIslandNotice]
  );

  const linkRepoToProject = useCallback(
    (repoId: string, projectId: string) => {
      const repo =
        repos.find((r) => r.id === repoId) ||
        trendingRepos.find((r) => r.id === repoId);
      const proj = projects.find((p) => p.id === projectId);
      if (!repo || !proj) return;

      // Ensure repo is saved in personal vault when linked
      setRepos((prev) =>
        prev.some((r) => r.id === repo.id)
          ? prev.map((r) => (r.id === repo.id ? { ...r, saved: true } : r))
          : [{ ...repo, saved: true }, ...prev]
      );
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId && !p.linkedRepoIds.includes(repo.id)
            ? { ...p, linkedRepoIds: [...p.linkedRepoIds, repo.id] }
            : p
        )
      );
      pushIslandNotice({
        title: `Đã gắn ${repo.name}`,
        detail: `Liên kết vào dự án "${proj.name}"`,
        tone: "emerald",
      });
    },
    [projects, pushIslandNotice, repos, trendingRepos]
  );

  const addEmail = useCallback(
    (input: {
      subject: string;
      sender: string;
      senderEmail: string;
      accountEmail: string;
      aiSummary: string;
      projectId?: string;
    }) => {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      const newEmail: EmailThread = {
        id: `mail_${Date.now()}`,
        subject: input.subject.trim(),
        sender: input.sender.trim() || "Khách hàng",
        senderEmail: input.senderEmail.trim(),
        accountEmail:
          input.accountEmail ||
          googleAccounts[0]?.email ||
          currentUser?.email ||
          "",
        snippet: input.aiSummary.trim(),
        aiSummary: input.aiSummary.trim() || "Luồng trao đổi công việc.",
        time,
        unread: true,
        projectId: input.projectId || undefined,
      };
      setEmails((prev) => [newEmail, ...prev]);
      if (input.projectId) {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === input.projectId
              ? { ...p, linkedEmailIds: [...p.linkedEmailIds, newEmail.id] }
              : p
          )
        );
      }
      pushIslandNotice({
        title: "Đã ghi nhận luồng Email",
        detail: newEmail.subject,
        tone: "blue",
      });
    },
    [currentUser?.email, googleAccounts, pushIslandNotice]
  );

  const createQuickMeet = useCallback(
    async (
      title: string,
      startTime: string,
      endTime: string,
      type: CalendarEvent["type"],
      projectId?: string,
      accountEmail?: string,
      date?: string
    ) => {
      const targetEmail =
        accountEmail ||
        googleAccounts.find((a) => a.connected)?.email ||
        googleAccounts[0]?.email ||
        currentUser?.email ||
        "";
      const targetAccount = googleAccounts.find(
        (a) => a.email.toLowerCase() === targetEmail.toLowerCase()
      );
      const eventDate =
        date ||
        new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

      // If this Google account is OAuth-connected, create a REAL Google Calendar event (+ real Google Meet link)
      if (targetAccount?.connected) {
        try {
          const res = await fetch("/api/google/calendar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: title.trim(),
              date: eventDate,
              startTime: startTime || "09:00",
              endTime: endTime || "09:30",
              type,
              accountEmail: targetAccount.email,
            }),
          });
          const data = await res.json();
          if (res.ok && data.event) {
            const created: CalendarEvent = {
              ...data.event,
              projectId: projectId || undefined,
            };
            setEvents((prev) => [created, ...prev]);
            pushIslandNotice({
              title:
                type === "meet"
                  ? "Đã tạo Google Meet thật trên Calendar"
                  : "Đã thêm lên Google Calendar",
              detail: `${created.title} (${created.startTime} - ${created.endTime})`,
              tone: "emerald",
            });
            return;
          }
          pushIslandNotice({
            title: "Lỗi tạo Google Calendar",
            detail: data?.error || "Vui lòng kiểm tra lại kết nối Google",
            tone: "orange",
          });
          return;
        } catch {
          pushIslandNotice({
            title: "Không thể kết nối Google Calendar",
            detail: "Đã lưu tạm ở chế độ local",
            tone: "orange",
          });
        }
      }

      // Fallback local-only event (never generate fake meet.google.com links)
      const newEvent: CalendarEvent = {
        id: `ev_${Date.now()}`,
        title: title.trim(),
        date: eventDate,
        startTime: startTime || "09:00",
        endTime: endTime || "09:30",
        type,
        meetUrl: undefined,
        accountEmail: targetEmail,
        projectId: projectId || undefined,
        isGoogleSynced: false,
      };
      setEvents((prev) => [newEvent, ...prev]);
      pushIslandNotice({
        title:
          type === "meet"
            ? "Đã lưu lịch (chưa tạo phòng Meet thật)"
            : "Đã thêm lịch nội bộ",
        detail:
          type === "meet"
            ? "Kết nối Google OAuth ở mục Lịch để tạo link Google Meet thật"
            : `${newEvent.title} (${newEvent.startTime} - ${newEvent.endTime})`,
        tone: type === "meet" ? "orange" : "blue",
      });
    },
    [currentUser?.email, googleAccounts, pushIslandNotice]
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      const target = events.find((e) => e.id === eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      if (target?.isGoogleSynced) {
        try {
          await fetch(
            `/api/google/calendar?id=${encodeURIComponent(
              eventId
            )}&accountEmail=${encodeURIComponent(target.accountEmail)}`,
            { method: "DELETE" }
          );
        } catch {
          // ignore
        }
      }
      pushIslandNotice({
        title: "Đã xóa lịch",
        detail: target?.title || "Sự kiện đã được xóa",
        tone: "blue",
      });
    },
    [events, pushIslandNotice]
  );

  const clearLocalEvents = useCallback(() => {
    setEvents((prev) => prev.filter((e) => e.isGoogleSynced));
    pushIslandNotice({
      title: "Đã dọn lịch local cũ",
      detail: "Chỉ giữ lại các lịch đồng bộ từ Google Calendar",
      tone: "blue",
    });
  }, [pushIslandNotice]);

  const addGoogleAccount = useCallback(
    (email: string, label: string) => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || googleAccounts.some((a) => a.email === normalized)) return;
      const colors = ["bg-blue-500", "bg-emerald-500", "bg-violet-500", "bg-orange-500"];
      setGoogleAccounts((prev) => [
        ...prev,
        {
          id: `acc_${Date.now()}`,
          email: normalized,
          label: label.trim() || "Tài khoản phụ",
          color: colors[prev.length % colors.length],
        },
      ]);
      pushIslandNotice({
        title: "Đã liên kết Google",
        detail: normalized,
        tone: "emerald",
      });
    },
    [googleAccounts, pushIslandNotice]
  );

  const addQuote = useCallback(
    (input: {
      title: string;
      client: string;
      projectId: string;
      validUntil: string;
      discountPercent: number;
    }) => {
      const id = `q_${Date.now()}`;
      const token = `sf-${Math.random().toString(36).slice(2, 8)}`;
      const newQuote: Quote = {
        id,
        projectId: input.projectId,
        title: input.title.trim(),
        client: input.client.trim() || "Khách hàng",
        status: "draft",
        publicToken: token,
        discountPercent: Number(input.discountPercent) || 0,
        validUntil: input.validUntil || "30 ngày",
        items: [],
      };
      setQuotes((prev) => [newQuote, ...prev]);
      pushIslandNotice({
        title: "Đã tạo bảng báo giá",
        detail: newQuote.title,
        tone: "emerald",
      });
      return id;
    },
    [pushIslandNotice]
  );

  const generateQuoteFromProject = useCallback(
    (projectId: string) => {
      const proj = projects.find((p) => p.id === projectId);
      if (!proj) return null;
      const features = proj.crawledData?.detectedFeatures || [];
      const id = `q_${Date.now()}`;
      const token = `sf-${Math.random().toString(36).slice(2, 8)}`;
      const newQuote: Quote = {
        id,
        projectId: proj.id,
        title: `Báo giá ${proj.name}`,
        client: proj.client,
        status: "draft",
        publicToken: token,
        discountPercent: 0,
        validUntil: proj.deadline || "30 ngày",
        items: features.map((f, idx) => ({
          id: `qi_${Date.now()}_${idx}`,
          name: f.name,
          description: f.description,
          hours: f.estimatedHours,
          rateVnd: f.rateVnd,
        })),
      };
      setQuotes((prev) => [newQuote, ...prev]);
      pushIslandNotice({
        title: "Đã tạo báo giá từ dữ liệu Crawl",
        detail: `${newQuote.items.length} hạng mục từ ${proj.domain || proj.name}`,
        tone: "emerald",
      });
      return id;
    },
    [projects, pushIslandNotice]
  );

  const addQuoteItem = useCallback(
    (
      quoteId: string,
      name: string,
      description: string,
      hours: number,
      rateVnd: number,
      repoId?: string
    ) => {
      if (!name.trim()) return;
      setQuotes((prev) =>
        prev.map((q) =>
          q.id === quoteId
            ? {
                ...q,
                items: [
                  ...q.items,
                  {
                    id: `qi_${Date.now()}`,
                    name: name.trim(),
                    description: description.trim() || "Hạng mục triển khai",
                    hours: Number(hours) || 1,
                    rateVnd: Number(rateVnd) || 0,
                    reusedRepoId: repoId,
                  },
                ],
              }
            : q
        )
      );
    },
    []
  );

  const updateQuoteStatus = useCallback(
    (quoteId: string, status: Quote["status"]) => {
      setQuotes((prev) =>
        prev.map((q) => (q.id === quoteId ? { ...q, status } : q))
      );
    },
    []
  );

  const deleteQuoteItem = useCallback((quoteId: string, itemId: string) => {
    setQuotes((prev) =>
      prev.map((q) =>
        q.id === quoteId
          ? { ...q, items: q.items.filter((it) => it.id !== itemId) }
          : q
      )
    );
  }, []);

  const deleteQuote = useCallback(
    (quoteId: string) => {
      const target = quotes.find((q) => q.id === quoteId);
      setQuotes((prev) => prev.filter((q) => q.id !== quoteId));
      if (previewQuoteId === quoteId) setPreviewQuoteId(null);
      pushIslandNotice({
        title: "Đã xóa báo giá",
        detail: target?.title || "Bảng báo giá đã được xóa",
        tone: "blue",
      });
    },
    [previewQuoteId, pushIslandNotice, quotes]
  );

  const addMcpServer = useCallback(
    (input: {
      name: string;
      transport: "stdio" | "sse";
      endpointOrCmd: string;
      description: string;
    }) => {
      if (!input.name.trim() || !input.endpointOrCmd.trim()) return;
      const newMcp: MCPServer = {
        id: `mcp_${Date.now()}`,
        name: input.name.trim(),
        transport: input.transport,
        endpointOrCmd: input.endpointOrCmd.trim(),
        status: "connected",
        toolsCount: 0,
        description: input.description.trim() || "MCP Server tùy chỉnh",
        enabled: true,
      };
      setMcps((prev) => [newMcp, ...prev]);
      pushIslandNotice({
        title: "Đã thêm MCP Server",
        detail: `${newMcp.name} (${newMcp.transport.toUpperCase()})`,
        tone: "indigo",
      });
    },
    [pushIslandNotice]
  );

  const toggleMcpServer = useCallback((mcpId: string) => {
    setMcps((prev) =>
      prev.map((m) =>
        m.id === mcpId
          ? {
              ...m,
              enabled: !m.enabled,
              status: !m.enabled ? "connected" : "idle",
            }
          : m
      )
    );
  }, []);

  // Cross-widget Drop Handler
  const handleDropOnTarget = useCallback(
    (target: string, explicitPayload?: DragPayload) => {
      const payload = explicitPayload ?? dragPayload;
      setDragPayload(null);
      setHoveredDropZone(null);
      if (!payload) return;

      if (target.startsWith("project:")) {
        const projectId = target.replace("project:", "");
        if (payload.type === "repo") {
          linkRepoToProject(payload.id, projectId);
        } else if (payload.type === "email") {
          setEmails((prev) =>
            prev.map((em) =>
              em.id === payload.id ? { ...em, projectId, unread: false } : em
            )
          );
          setProjects((prev) =>
            prev.map((p) =>
              p.id === projectId && !p.linkedEmailIds.includes(payload.id)
                ? { ...p, linkedEmailIds: [...p.linkedEmailIds, payload.id] }
                : p
            )
          );
          const proj = projects.find((p) => p.id === projectId);
          pushIslandNotice({
            title: "Đã gắn Email vào Dự án",
            detail: `"${payload.label}" → ${proj?.name ?? "Dự án"}`,
            tone: "blue",
          });
        }
        return;
      }

      if (target === "calendar") {
        if (payload.type === "task") {
          const task = tasks.find((t) => t.id === payload.id);
          createQuickMeet(
            `Focus: ${payload.label}`,
            "14:00",
            "15:30",
            "focus",
            task?.projectId
          );
        } else if (payload.type === "email") {
          const email = emails.find((e) => e.id === payload.id);
          createQuickMeet(
            `Meet: ${email?.sender ?? payload.label}`,
            "16:00",
            "16:30",
            "meet",
            email?.projectId,
            email?.accountEmail
          );
        }
        return;
      }

      if (target === "quote") {
        const draftQuote = quotes.find((q) => q.status === "draft") ?? quotes[0];
        if (!draftQuote) {
          pushIslandNotice({
            title: "Chưa có Báo giá nháp",
            detail: "Hãy tạo Báo giá trước khi kéo Repo/Email thả vào",
            tone: "orange",
            actionLabel: "Tạo Báo giá",
            onAction: () => setActiveView("quotes"),
          });
          return;
        }
        if (payload.type === "repo") {
          const repo =
            repos.find((r) => r.id === payload.id) ||
            trendingRepos.find((r) => r.id === payload.id);
          addQuoteItem(
            draftQuote.id,
            `Tích hợp ${repo?.name ?? payload.label}`,
            "Tái sử dụng repo từ kho yêu thích",
            8,
            800000,
            payload.id
          );
          pushIslandNotice({
            title: "Đã thêm Repo vào Báo giá",
            detail: draftQuote.title,
            tone: "emerald",
          });
        } else if (payload.type === "email") {
          addQuoteItem(
            draftQuote.id,
            `Hạng mục từ Email: ${payload.label.slice(0, 32)}`,
            "Bóc tách từ trao đổi khách hàng",
            12,
            800000
          );
          pushIslandNotice({
            title: "Đã thêm hạng mục từ Email",
            detail: draftQuote.title,
            tone: "indigo",
          });
        }
        return;
      }

      if (target === "island") {
        setAiProcessing(true);
        setTimeout(() => {
          setAiProcessing(false);
          pushIslandNotice({
            title: "Gemini Assistant",
            detail: `Đã ghi nhận "${payload.label}"`,
            tone: "indigo",
          });
        }, 500);
      }
    },
    [
      addQuoteItem,
      createQuickMeet,
      dragPayload,
      emails,
      linkRepoToProject,
      projects,
      pushIslandNotice,
      quotes,
      repos,
      tasks,
      trendingRepos,
    ]
  );

  const value = useMemo<FlowContextValue>(
    () => ({
      theme,
      toggleTheme,
      authReady,
      currentUser,
      login,
      register,
      requestPasswordReset,
      resetPassword,
      loginWithGoogle,
      logout,
      activeView,
      setActiveView,
      selectedProjectId,
      setSelectedProjectId,
      focusedProjectId,
      toggleFocusProject,
      clearFocus,
      projects,
      tasks,
      events,
      emails,
      repos,
      repoCategories,
      trendingRepos,
      trendingLoading,
      trendingUpdatedAt,
      quotes,
      mcps,
      googleAccounts,
      apiKeys,
      spotlightOpen,
      setSpotlightOpen,
      previewQuoteId,
      setPreviewQuoteId,
      dragPayload,
      setDragPayload,
      hoveredDropZone,
      setHoveredDropZone,
      handleDropOnTarget,
      islandNotice,
      dismissIslandNotice,
      pushIslandNotice,
      aiProcessing,
      saveApiKeys,
      crawlWebsite,
      refreshWeeklyTrending,
      googleConfigured,
      googleRedirectUri,
      googleSyncing,
      refreshGoogleStatus,
      syncGoogleCalendar,
      syncGoogleGmail,
      disconnectGoogleAccount,
      addProject,
      updateProject,
      deleteProject,
      toggleSopItem,
      addSopItem,
      advanceProjectStage,
      addTask,
      moveTaskStatus,
      deleteTask,
      addRepo,
      toggleSaveRepo,
      toggleFavoriteTrendingRepo,
      addRepoCategory,
      deleteRepoCategory,
      toggleRepoCategory,
      linkRepoToProject,
      addEmail,
      createQuickMeet,
      deleteEvent,
      clearLocalEvents,
      addGoogleAccount,
      addQuote,
      generateQuoteFromProject,
      addQuoteItem,
      deleteQuoteItem,
      deleteQuote,
      updateQuoteStatus,
      addMcpServer,
      toggleMcpServer,
    }),
    [
      theme,
      toggleTheme,
      authReady,
      currentUser,
      login,
      register,
      requestPasswordReset,
      resetPassword,
      loginWithGoogle,
      logout,
      activeView,
      selectedProjectId,
      focusedProjectId,
      toggleFocusProject,
      clearFocus,
      projects,
      tasks,
      events,
      emails,
      repos,
      repoCategories,
      trendingRepos,
      trendingLoading,
      trendingUpdatedAt,
      quotes,
      mcps,
      googleAccounts,
      apiKeys,
      spotlightOpen,
      previewQuoteId,
      dragPayload,
      hoveredDropZone,
      handleDropOnTarget,
      islandNotice,
      dismissIslandNotice,
      pushIslandNotice,
      aiProcessing,
      saveApiKeys,
      crawlWebsite,
      refreshWeeklyTrending,
      googleConfigured,
      googleRedirectUri,
      googleSyncing,
      refreshGoogleStatus,
      syncGoogleCalendar,
      syncGoogleGmail,
      disconnectGoogleAccount,
      addProject,
      updateProject,
      deleteProject,
      toggleSopItem,
      addSopItem,
      advanceProjectStage,
      addTask,
      moveTaskStatus,
      deleteTask,
      addRepo,
      toggleSaveRepo,
      toggleFavoriteTrendingRepo,
      addRepoCategory,
      deleteRepoCategory,
      toggleRepoCategory,
      linkRepoToProject,
      addEmail,
      createQuickMeet,
      deleteEvent,
      clearLocalEvents,
      addGoogleAccount,
      addQuote,
      generateQuoteFromProject,
      addQuoteItem,
      deleteQuoteItem,
      deleteQuote,
      updateQuoteStatus,
      addMcpServer,
      toggleMcpServer,
    ]
  );

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}

export function useFlow() {
  const ctx = useContext(FlowContext);
  if (!ctx) throw new Error("useFlow must be used inside FlowProvider");
  return ctx;
}
