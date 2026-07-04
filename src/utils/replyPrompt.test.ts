import { describe, expect, it } from 'vitest';
import type { InstagramLead, InstagramOutreachSettings } from '../types/instagram';
import { buildConversationSummaryPrompt, buildReplyPrompt } from './replyPrompt';
import { isValidLeads, normalizeLead } from './storage';
import { templatesForWarmth, VISIT_TEMPLATES } from './visitTemplates';

const settings: InstagramOutreachSettings = {
  displayName: 'チュウヤ',
  username: 'chuya',
  profileUrl: '',
  purpose: 'お店の集客',
  targetMemo: '',
  priorityRegion: '関西',
  ageConditionMemo: '',
  dmTone: 'ていねい・親しみやすい',
  ngExpressions: '絶対来て,今だけ',
  dailyFollowCheckLimit: 30,
  dailyDmCheckLimit: 20,
  memo: '',
  updatedAt: '2026-07-04T00:00:00.000Z',
};

function lead(overrides: Partial<InstagramLead>): InstagramLead {
  return {
    id: 'x',
    displayName: 'あやか',
    instagramId: 'ayaka_123',
    profileUrl: '',
    regionMemo: '大阪',
    ageMemo: '20代前半',
    interestMemo: '猫・カフェ',
    status: '会話中',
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
    conversationLog: '7/1 自分: はじめまして\n7/2 相手: ありがとう😊',
    cautionNotes: '営業っぽい話に反応薄い',
    warmth: '温度感あり',
    nextPolicy: '猫の話を続ける',
    funnelStage: '関係構築中',
    ...overrides,
  };
}

describe('buildConversationSummaryPrompt', () => {
  it('会話履歴・相手情報・安全ルールを含む', () => {
    const p = buildConversationSummaryPrompt(settings, lead({}));
    expect(p).toContain('7/2 相手: ありがとう😊');
    expect(p).toContain('営業っぽい話に反応薄い');
    expect(p).toContain('18歳以上');
    expect(p).toContain('温度感');
    expect(p).toContain('次に送るべき返信の方針');
  });
});

describe('buildReplyPrompt', () => {
  it('3パターン・メタ情報・段階指針・NG表現を含む', () => {
    const p = buildReplyPrompt(settings, lead({}), '返信への返答', '楽しかった！');
    expect(p).toContain('パターンA');
    expect(p).toContain('パターンB');
    expect(p).toContain('パターンC');
    expect(p).toContain('リスク');
    expect(p).toContain('送信前の注意点');
    expect(p).toContain('警戒あり: 雑談と安心感づくり');
    expect(p).toContain('絶対来て');
    expect(p).toContain('楽しかった！');
  });

  it('年齢未確認の相手には来店話題の禁止を明記する', () => {
    const p = buildReplyPrompt(settings, lead({ ageMemo: '' }), '返信への返答', '');
    expect(p).toContain('年齢未確認');
  });

  it('整理文モードは撤退向けの指示になる', () => {
    const p = buildReplyPrompt(settings, lead({}), '整理文（1週間返信なし）', '');
    expect(p).toContain('引き際');
    expect(p).not.toContain('相手からの最新の返信');
  });
});

describe('visitTemplates', () => {
  it('全温度感にテンプレートとヒントがある', () => {
    for (const g of VISIT_TEMPLATES) {
      expect(g.templates.length).toBeGreaterThanOrEqual(3);
      expect(g.hint.length).toBeGreaterThan(0);
    }
  });

  it('温度感で引ける（未設定は null）', () => {
    expect(templatesForWarmth('温度感あり')?.templates).toContain(
      'もしタイミング合えば一回話しに来て',
    );
    expect(templatesForWarmth('未設定')).toBeNull();
  });

  it('低温度のテンプレートに来店誘導が入っていない', () => {
    for (const w of ['警戒あり', '少し反応あり', '返信停止気味'] as const) {
      const g = templatesForWarmth(w);
      for (const t of g?.templates ?? []) {
        expect(t).not.toMatch(/来て|寄って|来店/);
      }
    }
  });
});

describe('normalizeLead（旧データ移行）', () => {
  it('旧形式のリード（会話メモ系フィールドなし）を既定値で補完する', () => {
    const old = { ...lead({}) } as Record<string, unknown>;
    delete old.conversationLog;
    delete old.cautionNotes;
    delete old.warmth;
    delete old.nextPolicy;
    delete old.funnelStage;
    delete old.platform;
    delete old.latestReply;
    delete old.replyDrafts;

    expect(isValidLeads([old])).toBe(true);
    const normalized = normalizeLead(old as unknown as InstagramLead);
    expect(normalized.conversationLog).toBe('');
    expect(normalized.warmth).toBe('未設定');
    expect(normalized.funnelStage).toBe('未設定');
    expect(normalized.platform).toBe('Instagram');
    expect(normalized.latestReply).toBe('');
    expect(normalized.replyDrafts).toEqual([]);
    expect(normalized.displayName).toBe('あやか');
  });

  it('壊れた replyDrafts は不正な要素だけ捨てる', () => {
    const draft = {
      id: 'd1',
      kind: '自然で軽い',
      text: 'こんにちは',
      scene: '',
      risk: '',
      caution: '',
      updatedAt: '2026-07-04T00:00:00.000Z',
    };
    const broken = { ...lead({}), replyDrafts: [draft, { bad: true }] } as unknown as InstagramLead;
    const normalized = normalizeLead(broken);
    expect(normalized.replyDrafts).toHaveLength(1);
    expect(normalized.replyDrafts[0].text).toBe('こんにちは');
  });

  it('既に値がある場合はそのまま保つ', () => {
    const normalized = normalizeLead(lead({}));
    expect(normalized.warmth).toBe('温度感あり');
    expect(normalized.conversationLog).toContain('はじめまして');
  });
});
