import type { InstagramLead } from '../types/instagram';

/**
 * Instagram公式「情報をダウンロード」エクスポート（followers_1.json / following.json）の
 * パースと、リード一覧とのフォロバ突合。すべてブラウザ内で処理し、外部送信はしない。
 */

export type ExportKind = 'followers' | 'following';

export type ParseResult =
  | { ok: true; kind: ExportKind | 'unknown'; usernames: string[] }
  | { ok: false; error: string };

/** @やURL・大文字小文字の揺れを吸収してユーザー名だけに正規化する */
export function normalizeUsername(raw: string): string {
  let s = raw.trim().toLowerCase();
  if (s === '') return '';
  // プロフィールURLからユーザー名を抜き出す
  const urlMatch = s.match(/instagram\.com\/([a-z0-9._]+)/);
  if (urlMatch) s = urlMatch[1];
  if (s.startsWith('@')) s = s.slice(1);
  // 末尾スラッシュ等の残骸を除去
  s = s.replace(/[/?#].*$/, '');
  return s;
}

interface ExportEntry {
  string_list_data?: { value?: unknown; href?: unknown }[];
}

function usernameFromEntry(entry: unknown): string | null {
  if (typeof entry !== 'object' || entry === null) return null;
  const items = (entry as ExportEntry).string_list_data;
  if (!Array.isArray(items) || items.length === 0) return null;
  const item = items[0];
  if (typeof item !== 'object' || item === null) return null;
  const value = typeof item.value === 'string' ? item.value : '';
  const href = typeof item.href === 'string' ? item.href : '';
  const name = normalizeUsername(value || href);
  return name === '' ? null : name;
}

function usernamesFromEntries(entries: unknown[]): string[] {
  const names: string[] = [];
  for (const entry of entries) {
    const name = usernameFromEntry(entry);
    if (name !== null && !names.includes(name)) names.push(name);
  }
  return names;
}

/**
 * followers_1.json（トップレベル配列）と following.json
 * （relationships_following でラップ）の両形式を受け付ける。
 */
export function parseInstagramExport(jsonText: string): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'JSONとして読み込めませんでした。Instagramのエクスポート（JSON形式）を選んでください。' };
  }

  let kind: ExportKind | 'unknown' = 'unknown';
  let entries: unknown[] | null = null;

  if (Array.isArray(parsed)) {
    // followers_1.json は素の配列
    entries = parsed;
    kind = 'followers';
  } else if (typeof parsed === 'object' && parsed !== null) {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.relationships_following)) {
      entries = obj.relationships_following;
      kind = 'following';
    } else if (Array.isArray(obj.relationships_followers)) {
      entries = obj.relationships_followers;
      kind = 'followers';
    }
  }

  if (entries === null) {
    return {
      ok: false,
      error: '想定外の形式です。followers_1.json または following.json（JSON形式のエクスポート）を選んでください。',
    };
  }

  const usernames = usernamesFromEntries(entries);
  if (entries.length > 0 && usernames.length === 0) {
    return { ok: false, error: 'ユーザー名を1件も読み取れませんでした。JSON形式（HTML形式ではなく）でエクスポートしてください。' };
  }
  return { ok: true, kind, usernames };
}

/* ---------- リードとの突合 ---------- */

/**
 * フォロバありへ昇格してよいステータス（DM以降のステータスは触らない）。
 * 確認済み/保留はフォロバなし後の整理判断なので、後からフォロバが来たら昇格させる。
 */
const FOLLOW_BACK_UPGRADABLE = new Set([
  '候補',
  'フォロー確認予定',
  'フォロー済み',
  'フォロバ待ち',
  'フォロバなし',
  '確認済み',
  '保留',
]);

/** フォロバなしへ変えてよいステータス（フォロー済みで結果待ちの人だけ。手動確認済みの状態は上書きしない） */
const NO_FOLLOW_BACK_TARGETS = new Set(['フォロー済み', 'フォロバ待ち']);

export interface FollowBackDiff {
  /** フォロバあり に更新される予定のリード */
  toFollowBack: InstagramLead[];
  /** フォロバなし に更新される予定のリード */
  toNoFollowBack: InstagramLead[];
  /** ユーザー名が空で突合できなかったリード */
  unmatched: InstagramLead[];
}

/**
 * フォロワー一覧（必須）とフォロー中一覧（任意）からリードの更新差分を計算する。
 * following を渡した場合、「自分がフォローしている相手」だけをフォロバなし判定の対象にする
 * （まだフォローしていない相手を誤ってフォロバなしにしないため）。
 * Instagramのエクスポートとの突合なので、他SNSのリードは（unmatched含め）一切対象にしない。
 */
export function diffFollowBack(
  leads: InstagramLead[],
  followers: string[],
  following: string[] | null,
): FollowBackDiff {
  const followerSet = new Set(followers.map(normalizeUsername));
  const followingSet = following === null ? null : new Set(following.map(normalizeUsername));

  const toFollowBack: InstagramLead[] = [];
  const toNoFollowBack: InstagramLead[] = [];
  const unmatched: InstagramLead[] = [];

  for (const lead of leads) {
    if (lead.platform !== 'Instagram') continue;
    const name = normalizeUsername(lead.instagramId) || normalizeUsername(lead.profileUrl);
    if (name === '') {
      unmatched.push(lead);
      continue;
    }
    if (followerSet.has(name)) {
      if (FOLLOW_BACK_UPGRADABLE.has(lead.status)) toFollowBack.push(lead);
    } else if (
      NO_FOLLOW_BACK_TARGETS.has(lead.status) &&
      (followingSet === null || followingSet.has(name))
    ) {
      toNoFollowBack.push(lead);
    }
  }

  return { toFollowBack, toNoFollowBack, unmatched };
}

/* ---------- 再突合リマインド ---------- */

export const RESYNC_INTERVAL_DAYS = 7;
const RESYNC_INTERVAL_MS = RESYNC_INTERVAL_DAYS * 24 * 60 * 60 * 1000;

/** 最終突合から一定日数が経った（または一度も突合していない）か */
export function isResyncRecommended(lastSyncedAt: string | null, now = new Date()): boolean {
  if (lastSyncedAt === null) return true;
  const last = new Date(lastSyncedAt).getTime();
  if (Number.isNaN(last)) return true;
  return now.getTime() - last >= RESYNC_INTERVAL_MS;
}

/** 差分をリード配列へ適用した新しい配列を返す（元配列は変更しない） */
export function applyFollowBackDiff(
  leads: InstagramLead[],
  diff: FollowBackDiff,
  now = new Date(),
): InstagramLead[] {
  const iso = now.toISOString();
  const followBackIds = new Set(diff.toFollowBack.map((l) => l.id));
  const noFollowBackIds = new Set(diff.toNoFollowBack.map((l) => l.id));

  return leads.map((lead) => {
    if (followBackIds.has(lead.id)) {
      return {
        ...lead,
        status: 'フォロバあり' as const,
        followBackAt: lead.followBackAt ?? iso,
        lastActionAt: iso,
      };
    }
    if (noFollowBackIds.has(lead.id)) {
      return { ...lead, status: 'フォロバなし' as const, lastActionAt: iso };
    }
    return lead;
  });
}
