import { describe, expect, it } from 'vitest';
import type { InstagramLead, SnsPlatform } from '../types/instagram';
import { snsOpenInfo } from './snsLinks';

function lead(platform: SnsPlatform, overrides: Partial<InstagramLead> = {}): InstagramLead {
  return {
    id: 'x',
    displayName: 'あやか',
    instagramId: '',
    profileUrl: '',
    regionMemo: '',
    ageMemo: '',
    interestMemo: '',
    status: '会話中',
    createdAt: '2026-07-01T00:00:00.000Z',
    lastActionAt: null,
    followedAt: null,
    followBackAt: null,
    dmSentAt: null,
    repliedAt: null,
    draftDm: '',
    memo: '',
    platform,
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

describe('snsOpenInfo', () => {
  it('プロフィールURLがあればどのSNSでもそれを開く', () => {
    const info = snsOpenInfo(lead('YAY', { profileUrl: 'https://example.com/me' }));
    expect(info.url).toBe('https://example.com/me');
    expect(info.guidance).toBeNull();
  });

  it('InstagramはIDからプロフィールURLを組み立てる（@は除去）', () => {
    const info = snsOpenInfo(lead('Instagram', { instagramId: '@ayaka_123' }));
    expect(info.url).toBe('https://www.instagram.com/ayaka_123/');
  });

  it('TikTokはIDから@付きURLを組み立てる', () => {
    const info = snsOpenInfo(lead('TikTok', { instagramId: 'ayaka_123' }));
    expect(info.url).toBe('https://www.tiktok.com/@ayaka_123');
  });

  it('YAYはURLが無ければ検索案内を出す', () => {
    const info = snsOpenInfo(lead('YAY', { instagramId: 'ayaka' }));
    expect(info.url).toBeNull();
    expect(info.guidance).toContain('YAY');
    expect(info.guidance).toContain('ayaka');
  });

  it('暇トークはURLが無ければアプリで検索する案内を出す', () => {
    const info = snsOpenInfo(lead('暇トーク'));
    expect(info.url).toBeNull();
    expect(info.guidance).toContain('暇トーク');
  });

  it('その他はURLが無ければ登録を促す', () => {
    const info = snsOpenInfo(lead('その他', { instagramId: 'someone' }));
    expect(info.url).toBeNull();
    expect(info.guidance).toContain('プロフィールURL');
  });
});
