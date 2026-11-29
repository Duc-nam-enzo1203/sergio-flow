export type ProjectStage =
  | "survey"
  | "quote"
  | "design"
  | "dev"
  | "test"
  | "handover";

export type ProjectType = "website" | "landing-page" | "ecommerce" | "webapp";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface GoogleAccountLink {
  id: string;
  email: string;
  label: string;
  color: string;
  connected?: boolean;
  picture?: string;
}

export interface SOPItem {
  id: string;
  label: string;
  done: boolean;
  stage: ProjectStage;
}

export interface KanbanTask {
  id: string;
  title: string;
  status: "todo" | "doing" | "done";
  estimateHours: number;
  projectId: string;
}

export interface CrawledFeatureItem {
  name: string;
  description: string;
  estimatedHours: number;
  rateVnd: number;
}

export interface ProjectCrawledData {
  sourceUrl: string;
  summary: string;
  source: string;
  crawledAt: string;
  detectedFeatures: CrawledFeatureItem[];
}

export interface RepoCategory {
  id: string;
  name: string;
}

export interface ApiKeysConfig {
  firecrawlApiKey: string;
  geminiApiKey: string;
}

export interface Project {
  id: string;
  name: string;
  projectType: ProjectType;
  client: string;
  clientContact: string;
  stage: ProjectStage;
  accent: "blue" | "indigo" | "emerald" | "orange";
  startDate: string;
  deadline: string;
  budgetVnd: number;
  depositVnd: number;
  domain: string;
  stagingUrl: string;
  hostingProvider: string;
  techStack: string;
  figmaUrl: string;
  repoUrl: string;
  driveFolderUrl: string;
  notes: string;
  crawledData?: ProjectCrawledData;
  sopChecklist: SOPItem[];
  linkedRepoIds: string[];
  linkedEmailIds: string[];
}

export interface QuoteItem {
  id: string;
  name: string;
  description: string;
  hours: number;
  rateVnd: number;
  reusedRepoId?: string;
}

export interface Quote {
  id: string;
  projectId: string;
  title: string;
  client: string;
  status: "draft" | "sent" | "approved";
  publicToken: string;
  discountPercent: number;
  validUntil: string;
  items: QuoteItem[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  date?: string;
  startTime: string;
  endTime: string;
  type: "meet" | "focus" | "deadline";
  meetUrl?: string;
  htmlLink?: string;
  accountEmail: string;
  projectId?: string;
  attendees?: string[];
  minutesUntil?: number;
  isGoogleSynced?: boolean;
}

export interface EmailThread {
  id: string;
  subject: string;
  sender: string;
  senderEmail: string;
  accountEmail: string;
  snippet: string;
  aiSummary: string;
  time: string;
  unread: boolean;
  projectId?: string;
  isGoogleSynced?: boolean;
}

export interface GitHubRepo {
  id: string;
  owner: string;
  name: string;
  fullName: string;
  stars: number;
  starsToday: number;
  language: string;
  url: string;
  aiSummaryVi: string;
  useCaseVi: string;
  tags: string[];
  categoryIds: string[];
  isTrending: boolean;
  saved: boolean;
}

export interface MCPServer {
  id: string;
  name: string;
  transport: "stdio" | "sse";
  endpointOrCmd: string;
  status: "connected" | "idle" | "error";
  toolsCount: number;
  description: string;
  enabled: boolean;
}

export type ActiveView =
  | "home"
  | "projects"
  | "quotes"
  | "calendar"
  | "repos"
  | "mcp"
  | "settings";

export type DragPayload =
  | { type: "repo"; id: string; label: string }
  | { type: "email"; id: string; label: string }
  | { type: "task"; id: string; label: string; projectId: string };
