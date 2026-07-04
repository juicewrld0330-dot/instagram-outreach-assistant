import { describe, expect, it } from 'vitest';
import type { InstagramLead } from '../types/instagram';
import { markAwaitingReply } from './leadActions';
import { deriveActionGroups, isStale } from './leadDerivations';

const NOW = new Date('2026-07-10T12:00:00.000Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000).toISOString();

function lead(overrides: Partial<InstagramLead>): InstagramLead {
  return {
    id: Math.random().toString(36).slice(2),
    displayName: '',
    instagramId: 'user_x',
    profileUrl: '',
    regionMemo: '',
    ageMemo: '',
    interestMemo: '',
    status: 'DM送信済み',
    createdAt: daysAgo(30),
    lastActionAt: null,
    followedAt: null,
    followBackAt: null,
    dmSentAt: null,
    repliedAt: null,
    draftDm: '',
    memo: '',
    platform: 'Instagram',
    latestReply: '',
    replyDrafts: [],
    conversationLog: '',
    cautionNotes: '',
    warmth: '未設定',
    nextPolicy: '',
    funnelStage: '未設定',
    ...overrides,
  };
}

describe('isStale', () => {
  it('送信から7日以上・返信なしなら stale（従来挙動）', () => {
    expect(isStale(lead({ dmSentAt: daysAgo(8) }), NOW)).toBe(true);
    expect(isStale(lead({ dmSentAt: daysAgo(3) }), NOW)).toBe(false);
  });

  it('一度返信があった後に再送信して7日経過なら stale になる（P1修正）', () => {
    const l = lead({
      status: '返信待ち',
      repliedAt: daysAgo(20), // 過去の返信
      dmSentAt: daysAgo(8), // その後にこちらが再送信
    });
    expect(isStale(l, NOW)).toBe(true);
  });

  it('最後の送信より後に返信があれば stale ではない', () => {
    const l = lead({ status: 'DM送信済み', dmSentAt: daysAgo(10), repliedAt: daysAgo(2) });
    expect(isStale(l, NOW)).toBe(false);
  });

  it('返信待ちステータスでも同じ判定が効く', () => {
    expect(isStale(lead({ status: '返信待ち', dmSentAt: daysAgo(8) }), NOW)).toBe(true);
    expect(isStale(lead({ status: '返信待ち', dmSentAt: null }), NOW)).toBe(false);
  });

  it('対象外ステータスや不正日時では stale にならない', () => {
    expect(isStale(lead({ status: '会話中', dmSentAt: daysAgo(10) }), NOW)).toBe(false);
    expect(isStale(lead({ dmSentAt: 'broken-date' }), NOW)).toBe(false);
  });
});

describe('markAwaitingReply', () => {
  it('dmSentAt が無ければ現在時刻を送信日時として記録する', () => {
    const updated = markAwaitingReply(lead({ dmSentAt: null }), NOW);
    expect(updated.status).toBe('返信待ち');
    expect(updated.dmSentAt).toBe(NOW.toISOString());
  });

  it('既に dmSentAt がある場合は上書きしない', () => {
    const sent = daysAgo(2);
    const updated = markAwaitingReply(lead({ dmSentAt: sent }), NOW);
    expect(updated.dmSentAt).toBe(sent);
  });
});

describe('deriveActionGroups（終端ステータスの除外）', () => {
  const find = (groups: ReturnType<typeof deriveActionGroups>, key: string) =>
    groups.find((g) => g.key === key)!;

  it('整理済みのリードはファネル系グループに出ない', () => {
    const active = lead({ status: '会話中', funnelStage: '日程調整中' });
    const closed = lead({ status: '整理済み', funnelStage: '日程調整中' });
    const groups = deriveActionGroups([active, closed], NOW);
    expect(find(groups, 'scheduling').leads).toEqual([active]);
  });

  it('既存の分類（返信あり・送信済みなど）は従来どおり', () => {
    const replied = lead({ status: '返信あり' });
    const waiting = lead({ status: '返信待ち', dmSentAt: daysAgo(1) });
    const groups = deriveActionGroups([replied, waiting], NOW);
    expect(find(groups, 'repliedNeedReply').leads).toEqual([replied]);
    expect(find(groups, 'dmSentWaiting').leads).toEqual([waiting]);
  });
});
