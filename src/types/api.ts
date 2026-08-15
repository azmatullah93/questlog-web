// Mirror of questlog-api Prisma models — keep in sync manually.

export interface User {
  id: string;
  email: string;
  displayName: string;
  characterClass: string;
  avatarUrl: string | null;
  createdAt: string;
}
export interface AuthResponse {
  user: User;
  accessToken: string;
}
export type BlockCategory =
  | "DSA"
  | "JOB_SEARCH"
  | "STACK_LEARNING"
  | "NETWORKING"
  | "BUILD"
  | "KICKOFF"
  | "BONUS"
  | "MEAL"
  | "BREAK";
export interface Block {
  id: string;
  templateId: string;
  key: string;
  title: string;
  description: string;
  startTime: number;
  endTime: number;
  category: BlockCategory;
  baseXP: number;
  isRestBlock: boolean;
  counterKey: string | null;
  counterLabel: string | null;
  sortOrder: number;
  isDynamic: boolean;
}
export interface ScheduleBlockInput {
  key: string;
  title: string;
  description?: string;
  startTime: number;
  endTime: number;
  category: BlockCategory;
  baseXP?: number;
  isRestBlock?: boolean;
  isDynamic?: boolean;
  counterKey?: string | null;
  counterLabel?: string | null;
  sortOrder?: number;
}
export interface EarlyFinishOffer {
  timelineEntryId: string;
  sourceBlockId: string | null;
  completedAt: string;
  finishMinute: number;
  remainingMinutes: number;
  originalEndTime: number;
  nextEntry: {
    timelineEntryId: string;
    sourceBlockId: string | null;
    title: string;
    startTime: number;
    endTime: number;
  } | null;
}
export interface BlockWithStatus extends Block {
  timelineEntryId: string;
  sourceBlockId: string | null;
  isCustom: boolean;
  overlaps: boolean;
  completed: boolean;
  completion: BlockCompletion | null;
}
export interface DailyLogResponse extends DailyLogView {
  earlyFinish?: EarlyFinishOffer | null;
  learningHoursApplied?: number;
}
export interface ScheduleTemplate {
  id: string;
  userId: string;
  name: string;
  isActive: boolean;
  timezone: string;
  startDate?: string | null;
  createdAt: string;
  blocks: Block[];
}
export type LearningTopicStatus = "QUEUED" | "ACTIVE" | "DONE";
export interface SkillNodeView {
  id: string;
  name: string;
  description: string;
  hoursRequired: number;
  sortOrder: number;
  unlockedAt: string | null;
  unlocked: boolean;
}
export interface LearningTopic {
  id: string;
  userId: string;
  name: string;
  description: string;
  icon: string;
  colorHex: string;
  queuePosition: number;
  status: LearningTopicStatus;
  startedAt: string | null;
  completedAt: string | null;
  totalHoursLogged: number;
  unlockedCount: number;
  totalNodes: number;
  nextNode: {
    id: string;
    name: string;
    hoursRequired: number;
    hoursRemaining: number;
  } | null;
  progressToNextNode: number;
  nodes: SkillNodeView[];
}
export type LearningPathCurrent =
  | { status: "ACTIVE"; topic: LearningTopic }
  | { status: "NO_ACTIVE_TOPIC"; topic: null };
export interface DailyLogView {
  id: string;
  date: string;
  notes: string;
  learningTopic: LearningTopic | null;
  blocks: BlockWithStatus[];
  counters: Array<{ key: string; value: string; updatedAt: string }>;
  xpEarnedToday: number;
}
export interface BlockCompletion {
  id: string;
  dailyLogId: string;
  blockId: string;
  completedAt: string;
  xpAwarded: number;
}
export interface StatsSummary {
  totalXP: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  rank: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  daysLogged: number;
  fullDays: number;
  countersAllTime: Record<string, number>;
  badgeCounts: { total: number; unlocked: number };
  activeBossBattle: BossBattle | null;
}
export interface TimeseriesPoint {
  date: string;
  xp: number;
  blocksCompleted: number;
}
export type BadgeTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
export interface Badge {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  tier: BadgeTier;
  ruleType: string;
  ruleConfig: any;
  unlocked: boolean;
  unlockedAt: string | null;
}
export interface BossBattle {
  id: string;
  userId: string;
  weekStartDate: string;
  title: string;
  description: string;
  xpReward: number;
  status: "ACTIVE" | "COMPLETED" | "FAILED";
  completedAt: string | null;
}
export interface SideQuest {
  id: string;
  userId: string;
  dailyLogId: string | null;
  title: string;
  description: string;
  xpReward: number;
  status: "OPEN" | "DONE";
  source: "MANUAL" | "DOCUMENT_IMPORT";
  createdAt: string;
}
export interface CounterEntry {
  id: string;
  dailyLogId: string;
  key: string;
  value: string;
  updatedAt: string;
}
export interface ImportedDocument {
  id: string;
  originalFilename: string;
  mimeType: string;
  parseStatus: string;
  createdAt: string;
  parsedSummary?: any;
}
export type WSEvent =
  | { type: "xp-gained"; amount: number; reason: string }
  | { type: "badge-unlocked"; badge: Badge; xpAwarded: number }
  | { type: "streak-updated"; currentStreak: number; longestStreak: number }
  | { type: "block-completed"; blockId: string; xpAwarded: number };
