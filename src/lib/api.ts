import type {
  AuthResponse,
  Badge,
  Block,
  BlockCategory,
  BossBattle,
  CounterEntry,
  DailyLogResponse,
  ImportedDocument,
  LearningPathCurrent,
  LearningTopic,
  ScheduleBlockInput,
  ScheduleTemplate,
  SideQuest,
  StatsSummary,
  TimeseriesPoint,
  User,
} from "../types/api";
import { ApiError } from "./errors";

const BASE = import.meta.env.VITE_API_URL.replace(/\/$/, "");
let accessToken: string | null = localStorage.getItem("accessToken");
let refreshPromise: Promise<string | null> | null = null;

export function setToken(t: string | null) {
  accessToken = t;
  t
    ? localStorage.setItem("accessToken", t)
    : localStorage.removeItem("accessToken");
}
export function getToken() {
  return accessToken;
}

async function refresh(): Promise<string | null> {
  try {
    const r = await fetch(`${BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (!r.ok) return null;
    const d = (await r.json()) as { accessToken: string };
    setToken(d.accessToken);
    return d.accessToken;
  } catch {
    return null;
  }
}

async function req<T>(
  method: string,
  path: string,
  body?: any,
  opts?: { json?: boolean },
): Promise<T> {
  const h: Record<string, string> = {};
  if (opts?.json !== false) h["Content-Type"] = "application/json";
  if (accessToken) h["Authorization"] = `Bearer ${accessToken}`;

  let r = await fetch(`${BASE}${path}`, {
    method,
    headers: h,
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    credentials: "include",
  });

  if (r.status === 401 && accessToken) {
    if (!refreshPromise) refreshPromise = refresh();
    const nt = await refreshPromise;
    refreshPromise = null;
    if (nt) {
      h["Authorization"] = `Bearer ${nt}`;
      r = await fetch(`${BASE}${path}`, {
        method,
        headers: h,
        body:
          body instanceof FormData
            ? body
            : body
              ? JSON.stringify(body)
              : undefined,
        credentials: "include",
      });
    } else {
      setToken(null);
      throw new ApiError("Session expired. Please log in again.", 401);
    }
  }
  if (!r.ok) {
    const e = await r.json().catch(() => ({ error: r.statusText }));
    throw new ApiError(e.error ?? "Request failed", r.status);
  }
  if (r.status === 204) return undefined as T;
  return r.json() as Promise<T>;
}

export const api = {
  auth: {
    register(b: { email: string; password: string; displayName: string }) {
      return req<AuthResponse>("POST", "/api/auth/register", b);
    },
    login(b: { email: string; password: string }) {
      return req<AuthResponse>("POST", "/api/auth/login", b);
    },
    refresh() {
      return req<{ accessToken: string }>("POST", "/api/auth/refresh");
    },
    logout() {
      return req<void>("POST", "/api/auth/logout");
    },
  },
  schedule: {
    getActive() {
      return req<ScheduleTemplate>("GET", "/api/schedule/active");
    },
    createBlock(body: ScheduleBlockInput) {
      return req<Block>("POST", "/api/schedule/blocks", body);
    },
    updateBlock(id: string, body: Partial<ScheduleBlockInput>) {
      return req<Block>("PATCH", `/api/schedule/blocks/${id}`, body);
    },
    toggleBlock(date: string, blockId: string) {
      return req<DailyLogResponse>(
        "POST",
        `/api/daily-logs/${date}/blocks/${blockId}/toggle`,
      );
    },
    startNext(date: string, blockId: string) {
      return req<DailyLogResponse>(
        "POST",
        `/api/daily-logs/${date}/blocks/${blockId}/start-next`,
      );
    },
    createCustom(
      date: string,
      blockId: string,
      body: {
        title: string;
        description?: string;
        category?: BlockCategory;
        baseXP?: number;
      },
    ) {
      return req<DailyLogResponse>(
        "POST",
        `/api/daily-logs/${date}/blocks/${blockId}/custom`,
        body,
      );
    },
    extend(
      date: string,
      blockId: string,
      body: { minutes: number; collision: "SHIFT_LATER" | "OVERLAP" },
    ) {
      return req<DailyLogResponse>(
        "POST",
        `/api/daily-logs/${date}/blocks/${blockId}/extend`,
        body,
      );
    },
    reorder(orderedIds: string[]) {
      return req<ScheduleTemplate>("POST", "/api/schedule/blocks/reorder", {
        orderedIds,
      });
    },
    bulkCreateBlocks(blocks: any[]) {
      return req<ScheduleTemplate>("POST", "/api/schedule/blocks/bulk", {
        blocks,
      });
    },
    reorderTimeline(date: string, orderedIds: string[]) {
      return req<DailyLogResponse>(
        "POST",
        `/api/daily-logs/${date}/blocks/reorder`,
        { orderedIds },
      );
    },
    deleteBlock(date: string, blockId: string) {
      return req<DailyLogResponse>(
        "DELETE",
        `/api/daily-logs/${date}/blocks/${blockId}`,
      );
    },
  },
  dailyLogs: {
    getDay(date: string) {
      return req<DailyLogResponse>("GET", `/api/daily-logs/${date}`);
    },
    updateCounter(
      date: string,
      key: string,
      body: { value?: string; increment?: number },
    ) {
      return req<CounterEntry>(
        "PATCH",
        `/api/daily-logs/${date}/counters/${key}`,
        body,
      );
    },
    updateNotes(date: string, notes: string) {
      return req<void>("PATCH", `/api/daily-logs/${date}/notes`, { notes });
    },
  },
  learningPath: {
    list() {
      return req<LearningTopic[]>("GET", "/api/learning-path");
    },
    current() {
      return req<LearningPathCurrent>("GET", "/api/learning-path/current");
    },
    create(body: {
      name: string;
      description?: string;
      icon?: string;
      colorHex?: string;
    }) {
      return req<LearningTopic>("POST", "/api/learning-path", body);
    },
    update(
      id: string,
      body: Partial<{
        name: string;
        description: string;
        icon: string;
        colorHex: string;
      }>,
    ) {
      return req<LearningTopic>("PATCH", `/api/learning-path/${id}`, body);
    },
    reorder(orderedIds: string[]) {
      return req<LearningTopic[]>("POST", "/api/learning-path/reorder", {
        orderedIds,
      });
    },
    logHours(id: string, hours: number) {
      return req<{ topic: LearningTopic; unlockedNodes: string[] }>(
        "POST",
        `/api/learning-path/${id}/log-hours`,
        { hours },
      );
    },
    setHours(id: string, totalHours: number) {
      return req<{ topic: LearningTopic; unlockedNodes: string[] }>(
        "PATCH",
        `/api/learning-path/${id}/hours`,
        { totalHours },
      );
    },
    complete(id: string) {
      return req<{
        path: LearningTopic[];
        badge: {
          id: string;
          key: string;
          name: string;
          icon: string;
          tier: string;
        };
        nextTopicId: string | null;
      }>("POST", `/api/learning-path/${id}/complete`);
    },
    uncomplete(id: string) {
      return req<LearningTopic[]>(
        "POST",
        `/api/learning-path/${id}/uncomplete`,
      );
    },
    delete(id: string) {
      return req<void>("DELETE", `/api/learning-path/${id}`);
    },
  },
  stats: {
    summary() {
      return req<StatsSummary>("GET", "/api/stats/summary");
    },
    timeseries(days = 30) {
      return req<TimeseriesPoint[]>(
        "GET",
        `/api/stats/timeseries?days=${days}`,
      );
    },
  },
  badges: {
    list() {
      return req<Record<string, Badge[]>>("GET", "/api/badges");
    },
  },
  bossBattles: {
    current() {
      return req<BossBattle | null>("GET", "/api/boss-battles/current");
    },
    history() {
      return req<BossBattle[]>("GET", "/api/boss-battles/history");
    },
    create(b: { title: string; description: string; xpReward: number }) {
      return req<BossBattle>("POST", "/api/boss-battles", b);
    },
    complete(id: string) {
      return req<BossBattle>("PATCH", `/api/boss-battles/${id}/complete`);
    },
    fail(id: string) {
      return req<BossBattle>("PATCH", `/api/boss-battles/${id}/fail`);
    },
  },
  sideQuests: {
    list(f?: { date?: string }) {
      const q = f?.date ? `?date=${f.date}` : "";
      return req<SideQuest[]>("GET", `/api/side-quests${q}`);
    },
    create(b: {
      title: string;
      description?: string;
      xpReward?: number;
      date?: string;
    }) {
      return req<SideQuest>("POST", "/api/side-quests", b);
    },
    bulkCreate(quests: any[]) {
      return req<SideQuest[]>("POST", "/api/side-quests/bulk", { quests });
    },
    complete(id: string) {
      return req<SideQuest>("PATCH", `/api/side-quests/${id}/complete`);
    },
    delete(id: string) {
      return req<void>("DELETE", `/api/side-quests/${id}`);
    },
  },
  imports: {
    upload(file: File) {
      const fd = new FormData();
      fd.append("file", file);
      return req<{ id: string }>("POST", "/api/imports", fd, { json: false });
    },
    list() {
      return req<ImportedDocument[]>("GET", "/api/imports");
    },
    preview(id: string) {
      return req<ImportedDocument>("GET", `/api/imports/${id}/preview`);
    },
    apply(id: string) {
      return req<any>("POST", `/api/imports/${id}/apply`);
    },
    reject(id: string) {
      return req<void>("POST", `/api/imports/${id}/reject`);
    },
  },
  user: {
    updateProfile(body: {
      displayName?: string;
      characterClass?: string;
      timezone?: string;
    }) {
      return req<User>("PATCH", "/api/user/profile", body);
    },
    deleteAccount(confirmation: string) {
      return req<void>("DELETE", "/api/user/account", { confirmation });
    },
  },
};
