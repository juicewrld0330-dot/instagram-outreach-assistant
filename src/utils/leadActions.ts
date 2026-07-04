import type {
  InstagramLead,
  LeadStatus,
  ReplyDraft,
  ReplyDraftKind,
  SnsPlatform,
} from '../types/instagram';

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  // 古い環境向けフォールバック
  return `lead_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export interface NewLeadInput {
  displayName: string;
  instagramId: string;
  profileUrl: string;
  regionMemo: string;
  ageMemo: string;
  interestMemo: string;
  status: LeadStatus;
  memo: string;
  platform: SnsPlatform;
}

export function createLead(input: NewLeadInput, now = new Date()): InstagramLead {
  const iso = now.toISOString();
  return {
    id: newId(),
    displayName: input.displayName.trim(),
    instagramId: input.instagramId.trim(),
    profileUrl: input.profileUrl.trim(),
    regionMemo: input.regionMemo.trim(),
    ageMemo: input.ageMemo.trim(),
    interestMemo: input.interestMemo.trim(),
    status: input.status,
    createdAt: iso,
    lastActionAt: null,
    followedAt: null,
    followBackAt: null,
    dmSentAt: null,
    repliedAt: null,
    draftDm: '',
    memo: input.memo.trim(),
    platform: input.platform,
    latestReply: '',
    replyDrafts: [],
    conversationLog: '',
    cautionNotes: '',
    warmth: '未設定',
    nextPolicy: '',
    funnelStage: '未設定',
  };
}

/** 空の返信文案を作る */
export function createReplyDraft(kind: ReplyDraftKind, now = new Date()): ReplyDraft {
  return { id: newId(), kind, text: '', scene: '', risk: '', caution: '', updatedAt: now.toISOString() };
}

/** ステータス変更（タイムスタンプは変えず lastActionAt のみ更新） */
export function setStatus(lead: InstagramLead, status: LeadStatus, now = new Date()): InstagramLead {
  return { ...lead, status, lastActionAt: now.toISOString() };
}

/** 「フォローした」手動記録 */
export function markFollowed(lead: InstagramLead, now = new Date()): InstagramLead {
  const iso = now.toISOString();
  return { ...lead, status: 'フォロバ待ち', followedAt: iso, lastActionAt: iso };
}

/** 「フォロバ確認」手動記録 */
export function markFollowBack(lead: InstagramLead, now = new Date()): InstagramLead {
  const iso = now.toISOString();
  return { ...lead, status: 'フォロバあり', followBackAt: lead.followBackAt ?? iso, lastActionAt: iso };
}

/** 「フォロバされていなかった」手動記録（followBackAt は付けない） */
export function markNoFollowBack(lead: InstagramLead, now = new Date()): InstagramLead {
  return { ...lead, status: 'フォロバなし', lastActionAt: now.toISOString() };
}

/** 「DM送信した」手動記録 */
export function markDmSent(lead: InstagramLead, now = new Date()): InstagramLead {
  const iso = now.toISOString();
  return { ...lead, status: 'DM送信済み', dmSentAt: iso, lastActionAt: iso };
}

/** 「返信が来た」手動記録 */
export function markReplied(lead: InstagramLead, now = new Date()): InstagramLead {
  const iso = now.toISOString();
  return { ...lead, status: '返信あり', repliedAt: iso, lastActionAt: iso };
}

/**
 * 「返信待ち」手動記録。
 * 送信日時が未記録のままだと7日経過（stale）判定が永久に成立しないため、
 * dmSentAt が無ければこのタイミングを送信日時として記録する。
 */
export function markAwaitingReply(lead: InstagramLead, now = new Date()): InstagramLead {
  const iso = now.toISOString();
  return { ...lead, status: '返信待ち', dmSentAt: lead.dmSentAt ?? iso, lastActionAt: iso };
}
