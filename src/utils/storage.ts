import {
  LEAD_STATUSES,
  type InstagramLead,
  type InstagramOutreachSettings,
  type LeadStatus,
} from '../types/instagram';

export const SETTINGS_KEY = 'chuya_instagram_outreach_settings';
export const LEADS_KEY = 'chuya_instagram_outreach_leads';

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
    isStringField(o.memo)
  );
}

export function isValidLeads(x: unknown): x is InstagramLead[] {
  return Array.isArray(x) && x.every(isValidLead);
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
    if (isValidLeads(parsed)) return parsed;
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
