import { describe, expect, it } from 'vitest';
import type { InstagramLead, SnsPlatform } from '../types/instagram';
import { sanitizeProfileUrl, snsOpenInfo } from './snsLinks';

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

describe('sanitizeProfileUrl（危険スキーム・不正URLの拒否）', () => {
  it('http / https は許可する', () => {
    expect(sanitizeProfileUrl('https://example.com/me')).toBe('https://example.com/me');
    expect(sanitizeProfileUrl('http://example.com/')).toBe('http://example.com/');
  });

  it('javascript: / data: / file: / intent: は null', () => {
    expect(sanitizeProfileUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeProfileUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeProfileUrl('file:///etc/passwd')).toBeNull();
    expect(sanitizeProfileUrl('intent://scan/#Intent;scheme=zxing;end')).toBeNull();
  });

  it('解析不能な文字列・空文字は null', () => {
    expect(sanitizeProfileUrl('ただの文字列')).toBeNull();
    expect(sanitizeProfileUrl('   ')).toBeNull();
    expect(sanitizeProfileUrl('')).toBeNull();
  });
});

describe('snsOpenInfo（危険URL・不正IDの安全化）', () => {
  it('危険スキームのprofileUrlはリンクにせず、有効なIDがあればそちらでURLを組み立てる', () => {
    const info = snsOpenInfo(
      lead('Instagram', { profileUrl: 'javascript:alert(1)', instagramId: 'ayaka_123' }),
    );
    expect(info.url).toBe('https://www.instagram.com/ayaka_123/');
  });

  it('危険スキームのprofileUrlでIDも無ければ検索案内へ落とす', () => {
    const info = snsOpenInfo(lead('YAY', { profileUrl: 'data:text/html,x' }));
    expect(info.url).toBeNull();
    expect(info.guidance).toContain('YAY');
  });

  it.each([
    ['スラッシュ入り', 'ayaka/123'],
    ['クエスチョン入り', 'ayaka?x=1'],
    ['ハッシュ入り', 'ayaka#top'],
    ['改行入り', 'ayaka\n123'],
    ['31文字超（Instagram上限超え）', 'a'.repeat(31)],
    ['空白入り', 'ayaka 123'],
  ])('Instagramの不正ID（%s）はURL生成せず検索案内へ', (_label, id) => {
    const info = snsOpenInfo(lead('Instagram', { instagramId: id }));
    expect(info.url).toBeNull();
    expect(info.guidance).toContain('検索');
  });

  it('TikTokの不正ID（25文字超・記号入り）はURL生成しない', () => {
    expect(snsOpenInfo(lead('TikTok', { instagramId: 'a'.repeat(25) })).url).toBeNull();
    expect(snsOpenInfo(lead('TikTok', { instagramId: 'ab/cd' })).url).toBeNull();
  });
});
