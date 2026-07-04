import {
  FUNNEL_STAGES,
  LEAD_STATUSES,
  REPLY_DRAFT_KINDS,
  SNS_PLATFORMS,
  WARMTH_LEVELS,
  type FollowBackSyncRecord,
  type FunnelStage,
  type InstagramLead,
  type InstagramOutreachSettings,
  type LeadStatus,
  type ReplyDraft,
  type SnsPlatform,
  type WarmthLevel,
} from '../types/instagram';

export const SETTINGS_KEY = 'chuya_instagram_outreach_settings';
export const LEADS_KEY = 'chuya_instagram_outreach_leads';
export const FOLLOWBACK_HISTORY_KEY = 'chuya_instagram_outreach_followback_history';

/** 保持する突合履歴の最大件数 */
const HISTORY_LIMIT = 20;

export function createDefaultSettings(): InstagramOutreachSettings {
  return {
    displayName: '',
    username: '',
    profileUrl: '',
    purpose: '',
    targetMemo: '',
    priorityRegion: '',
    ageConditionMemo: '',
    dmTone: 'ていねい・親しみやすい',
    ngExpressions: '',
    dailyFollowCheckLimit: 30,
    dailyDmCheckLimit: 20,
    memo: '',
    updatedAt: new Date().toISOString(),
  };
}

/* ---------- 型ガード ---------- */

function isStringField(v: unknown): v is string {
  return typeof v === 'string';
}

function isLeadStatus(v: unknown): v is LeadStatus {
  return typeof v === 'string' && (LEAD_STATUSES as string[]).includes(v);
}

function isNullableString(v: unknown): v is string | null {
  return v === null || typeof v === 'string';
}

export function isValidSettings(x: unknown): x is InstagramOutreachSettings {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    isStringField(o.displayName) &&
    isStringField(o.username) &&
    isStringField(o.profileUrl) &&
    isStringField(o.purpose) &&
    isStringField(o.targetMemo) &&
    isStringField(o.priorityRegion) &&
    isStringField(o.ageConditionMemo) &&
    isStringField(o.dmTone) &&
    isStringField(o.ngExpressions) &&
    typeof o.dailyFollowCheckLimit === 'number' &&
    typeof o.dailyDmCheckLimit === 'number' &&
    isStringField(o.memo) &&
    isStringField(o.updatedAt)
  );
}

/** 任意フィールド（v2追加分）: 存在しない（旧データ）か、正しい型であること */
function isOptionalString(v: unknown): boolean {
  return v === undefined || typeof v === 'string';
}

function isValidLead(x: unknown): x is InstagramLead {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    isStringField(o.id) &&
    isStringField(o.displayName) &&
    isStringField(o.instagramId) &&
    isStringField(o.profileUrl) &&
    isStringField(o.regionMemo) &&
    isStringField(o.ageMemo) &&
    isStringField(o.interestMemo) &&
    isLeadStatus(o.status) &&
    isStringField(o.createdAt) &&
    isNullableString(o.lastActionAt) &&
    isNullableString(o.followedAt) &&
    isNullableString(o.followBackAt) &&
    isNullableString(o.dmSentAt) &&
    isNullableString(o.repliedAt) &&
    isStringField(o.draftDm) &&
    isStringField(o.memo) &&
    // v2追加フィールド（旧データには無いので undefined を許容）
    isOptionalString(o.conversationLog) &&
    isOptionalString(o.cautionNotes) &&
    isOptionalString(o.nextPolicy)
  );
}

export function isValidLeads(x: unknown): x is InstagramLead[] {
  return Array.isArray(x) && x.every(isValidLead);
}

function isValidReplyDraft(x: unknown): x is ReplyDraft {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    isStringField(o.id) &&
    typeof o.kind === 'string' &&
    (REPLY_DRAFT_KINDS as string[]).includes(o.kind) &&
    isStringField(o.text) &&
    isStringField(o.scene) &&
    isStringField(o.risk) &&
    isStringField(o.caution) &&
    isStringField(o.updatedAt)
  );
}

/**
 * v2/v3で追加したフィールドを既定値で補完する（旧データ移行）。
 * 不正値は既定値に落とし、既存フィールドはそのまま保つ。
 */
export function normalizeLead(lead: InstagramLead): InstagramLead {
  const o = lead as unknown as Record<string, unknown>;
  const warmth = (WARMTH_LEVELS as string[]).includes(o.warmth as string)
    ? (o.warmth as WarmthLevel)
    : '未設定';
  const funnelStage = (FUNNEL_STAGES as string[]).includes(o.funnelStage as string)
    ? (o.funnelStage as FunnelStage)
    : '未設定';
  const platform = (SNS_PLATFORMS as string[]).includes(o.platform as string)
    ? (o.platform as SnsPlatform)
    : 'Instagram';
  const replyDrafts = Array.isArray(o.replyDrafts) ? o.replyDrafts.filter(isValidReplyDraft) : [];
  return {
    ...lead,
    conversationLog: typeof o.conversationLog === 'string' ? o.conversationLog : '',
    cautionNotes: typeof o.cautionNotes === 'string' ? o.cautionNotes : '',
    warmth,
    nextPolicy: typeof o.nextPolicy === 'string' ? o.nextPolicy : '',
    funnelStage,
    platform,
    latestReply: typeof o.latestReply === 'string' ? o.latestReply : '',
    replyDrafts,
  };
}

export function normalizeLeads(leads: InstagramLead[]): InstagramLead[] {
  return leads.map(normalizeLead);
}

/* ---------- 読み書き ---------- */

export function loadSettings(): InstagramOutreachSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return createDefaultSettings();
    const parsed: unknown = JSON.parse(raw);
    if (isValidSettings(parsed)) return parsed;
    return createDefaultSettings();
  } catch {
    // JSON.parse失敗や型不一致でもクラッシュさせず既定値へフォールバックする
    return createDefaultSettings();
  }
}

export function saveSettings(settings: InstagramOutreachSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // localStorage書き込み不可（容量超過・プライベートモード等）でも無視して継続する
  }
}

export function loadLeads(): InstagramLead[] {
  try {
    const raw = localStorage.getItem(LEADS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (isValidLeads(parsed)) return normalizeLeads(parsed);
    return [];
  } catch {
    return [];
  }
}

export function saveLeads(leads: InstagramLead[]): void {
  try {
    localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
  } catch {
    // 上に同じ
  }
}

/* ---------- フォロバ突合履歴 ---------- */

function isValidSyncRecord(x: unknown): x is FollowBackSyncRecord {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    isStringField(o.syncedAt) &&
    typeof o.followersCount === 'number' &&
    typeof o.withFollowing === 'boolean' &&
    typeof o.followBackApplied === 'number' &&
    typeof o.noFollowBackApplied === 'number'
  );
}

export function isValidFollowBackHistory(x: unknown): x is FollowBackSyncRecord[] {
  return Array.isArray(x) && x.every(isValidSyncRecord);
}

export function loadFollowBackHistory(): FollowBackSyncRecord[] {
  try {
    const raw = localStorage.getItem(FOLLOWBACK_HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (isValidFollowBackHistory(parsed)) return parsed;
    return [];
  } catch {
    return [];
  }
}

export function saveFollowBackHistory(history: FollowBackSyncRecord[]): void {
  try {
    localStorage.setItem(FOLLOWBACK_HISTORY_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT)));
  } catch {
    // localStorage書き込み不可でも無視して継続する
  }
}
