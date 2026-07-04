import { describe, expect, it } from 'vitest';
import type { InstagramLead } from '../types/instagram';
import {
  applyFollowBackDiff,
  diffFollowBack,
  isResyncRecommended,
  normalizeUsername,
  parseInstagramExport,
} from './followback';

function lead(overrides: Partial<InstagramLead>): InstagramLead {
  return {
    id: Math.random().toString(36).slice(2),
    displayName: '',
    instagramId: '',
    profileUrl: '',
    regionMemo: '',
    ageMemo: '',
    interestMemo: '',
    status: '候補',
    createdAt: '2026-07-01T00:00:00.000Z',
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

describe('normalizeUsername', () => {
  it('@・大文字・URL形式の揺れを吸収する', () => {
    expect(normalizeUsername('@Ayaka_123')).toBe('ayaka_123');
    expect(normalizeUsername('https://www.instagram.com/ayaka_123/')).toBe('ayaka_123');
    expect(normalizeUsername('https://www.instagram.com/ayaka_123?igsh=x')).toBe('ayaka_123');
    expect(normalizeUsername('  ayaka_123 ')).toBe('ayaka_123');
    expect(normalizeUsername('')).toBe('');
  });
});

describe('parseInstagramExport', () => {
  const entry = (value: string) => ({
    title: '',
    media_list_data: [],
    string_list_data: [
      { href: `https://www.instagram.com/${value}`, value, timestamp: 1750000000 },
    ],
  });

  it('followers_1.json（トップレベル配列）を読める', () => {
    const json = JSON.stringify([entry('user_a'), entry('User_B')]);
    const result = parseInstagramExport(json);
    expect(result).toEqual({ ok: true, kind: 'followers', usernames: ['user_a', 'user_b'] });
  });

  it('following.json（relationships_followingラップ）を読める', () => {
    const json = JSON.stringify({ relationships_following: [entry('user_c')] });
    const result = parseInstagramExport(json);
    expect(result).toEqual({ ok: true, kind: 'following', usernames: ['user_c'] });
  });

  it('valueが無くてもhrefからユーザー名を取れる', () => {
    const json = JSON.stringify([
      { string_list_data: [{ href: 'https://www.instagram.com/user_d' }] },
    ]);
    const result = parseInstagramExport(json);
    expect(result).toEqual({ ok: true, kind: 'followers', usernames: ['user_d'] });
  });

  it('壊れたJSONはエラーを返す', () => {
    const result = parseInstagramExport('{not json');
    expect(result.ok).toBe(false);
  });

  it('想定外の形式はエラーを返す', () => {
    const result = parseInstagramExport(JSON.stringify({ something: 'else' }));
    expect(result.ok).toBe(false);
  });

  it('エントリはあるのにユーザー名が読めない場合はエラーを返す', () => {
    const result = parseInstagramExport(JSON.stringify([{ title: 'x' }]));
    expect(result.ok).toBe(false);
  });

  it('空配列は0件として成功する', () => {
    const result = parseInstagramExport('[]');
    expect(result).toEqual({ ok: true, kind: 'followers', usernames: [] });
  });
});

describe('diffFollowBack', () => {
  it('フォロワーに居る「フォロー済み」の相手はフォロバありへ', () => {
    const a = lead({ instagramId: 'user_a', status: 'フォロー済み' });
    const diff = diffFollowBack([a], ['user_a'], null);
    expect(diff.toFollowBack).toEqual([a]);
    expect(diff.toNoFollowBack).toEqual([]);
  });

  it('フォロワーに居ない「フォロバ待ち」の相手はフォロバなしへ', () => {
    const a = lead({ instagramId: 'user_a', status: 'フォロバ待ち' });
    const diff = diffFollowBack([a], ['someone_else'], null);
    expect(diff.toNoFollowBack).toEqual([a]);
  });

  it('DM送信済み以降のステータスは変更対象にしない', () => {
    const sent = lead({ instagramId: 'user_a', status: 'DM送信済み' });
    const talking = lead({ instagramId: 'user_b', status: '会話中' });
    const diff = diffFollowBack([sent, talking], ['user_a'], null);
    expect(diff.toFollowBack).toEqual([]);
    expect(diff.toNoFollowBack).toEqual([]);
  });

  it('手動確認済みの「フォロバあり」は降格しない', () => {
    const a = lead({ instagramId: 'user_a', status: 'フォロバあり' });
    const diff = diffFollowBack([a], [], null);
    expect(diff.toNoFollowBack).toEqual([]);
  });

  it('保留・確認済みの相手も、後からフォロバが来たらフォロバありへ昇格する', () => {
    const held = lead({ instagramId: 'user_a', status: '保留' });
    const reviewed = lead({ instagramId: 'user_b', status: '確認済み' });
    const diff = diffFollowBack([held, reviewed], ['user_a', 'user_b'], null);
    expect(diff.toFollowBack).toEqual([held, reviewed]);
  });

  it('アンフォロー済み・保留・確認済みはフォロバなし判定の対象にしない', () => {
    const unfollowed = lead({ instagramId: 'user_a', status: 'アンフォロー済み' });
    const held = lead({ instagramId: 'user_b', status: '保留' });
    const diff = diffFollowBack([unfollowed, held], [], null);
    expect(diff.toNoFollowBack).toEqual([]);
  });

  it('following一覧を渡すと、自分がフォローしていない相手はフォロバなし判定から除外する', () => {
    const notFollowed = lead({ instagramId: 'user_a', status: 'フォロー済み' });
    const followed = lead({ instagramId: 'user_b', status: 'フォロー済み' });
    const diff = diffFollowBack([notFollowed, followed], [], ['user_b']);
    expect(diff.toNoFollowBack).toEqual([followed]);
  });

  it('IDが空の候補者は unmatched に入る', () => {
    const a = lead({ instagramId: '', profileUrl: '', status: 'フォロー済み' });
    const diff = diffFollowBack([a], ['user_a'], null);
    expect(diff.unmatched).toEqual([a]);
  });

  it('Instagram以外のリードは同名IDでも一切更新しない（unmatchedにも含めない）', () => {
    const tiktok = lead({ instagramId: 'user_a', status: 'フォロー済み', platform: 'TikTok' });
    const yay = lead({ instagramId: 'user_a', status: 'フォロバ待ち', platform: 'YAY' });
    const hima = lead({ instagramId: 'user_a', status: 'フォロー済み', platform: '暇トーク' });
    const other = lead({ instagramId: '', status: 'フォロー済み', platform: 'その他' });
    const insta = lead({ instagramId: 'user_a', status: 'フォロー済み', platform: 'Instagram' });

    const diff = diffFollowBack([tiktok, yay, hima, other, insta], ['user_a'], null);
    expect(diff.toFollowBack).toEqual([insta]);
    expect(diff.toNoFollowBack).toEqual([]);
    expect(diff.unmatched).toEqual([]);

    const diffNoMatch = diffFollowBack([tiktok, yay, hima], ['someone_else'], null);
    expect(diffNoMatch.toFollowBack).toEqual([]);
    expect(diffNoMatch.toNoFollowBack).toEqual([]);
    expect(diffNoMatch.unmatched).toEqual([]);
  });

  it('IDが空でもプロフィールURLから突合できる', () => {
    const a = lead({
      instagramId: '',
      profileUrl: 'https://www.instagram.com/user_a/',
      status: 'フォロー済み',
    });
    const diff = diffFollowBack([a], ['user_a'], null);
    expect(diff.toFollowBack).toEqual([a]);
  });
});

describe('isResyncRecommended', () => {
  const now = new Date('2026-07-04T12:00:00.000Z');

  it('一度も突合していなければ true', () => {
    expect(isResyncRecommended(null, now)).toBe(true);
  });

  it('7日以上前なら true、7日未満なら false', () => {
    expect(isResyncRecommended('2026-06-26T12:00:00.000Z', now)).toBe(true);
    expect(isResyncRecommended('2026-06-27T12:00:00.000Z', now)).toBe(true);
    expect(isResyncRecommended('2026-06-30T12:00:00.000Z', now)).toBe(false);
    expect(isResyncRecommended('2026-07-04T11:00:00.000Z', now)).toBe(false);
  });

  it('日時として読めない値は true（安全側に倒す）', () => {
    expect(isResyncRecommended('broken-date', now)).toBe(true);
  });
});

describe('applyFollowBackDiff', () => {
  it('差分どおりにステータスと日時を更新し、他のリードは変更しない', () => {
    const now = new Date('2026-07-04T10:00:00.000Z');
    const up = lead({ instagramId: 'user_a', status: 'フォロー済み' });
    const down = lead({ instagramId: 'user_b', status: 'フォロバ待ち' });
    const untouched = lead({ instagramId: 'user_c', status: '会話中' });

    const updated = applyFollowBackDiff(
      [up, down, untouched],
      { toFollowBack: [up], toNoFollowBack: [down], unmatched: [] },
      now,
    );

    expect(updated[0].status).toBe('フォロバあり');
    expect(updated[0].followBackAt).toBe(now.toISOString());
    expect(updated[1].status).toBe('フォロバなし');
    expect(updated[1].followBackAt).toBeNull();
    expect(updated[2]).toBe(untouched);
  });

  it('既にfollowBackAtがある場合は上書きしない', () => {
    const existing = '2026-06-01T00:00:00.000Z';
    const a = lead({ instagramId: 'user_a', status: 'フォロバなし', followBackAt: existing });
    const updated = applyFollowBackDiff([a], {
      toFollowBack: [a],
      toNoFollowBack: [],
      unmatched: [],
    });
    expect(updated[0].followBackAt).toBe(existing);
  });
});
