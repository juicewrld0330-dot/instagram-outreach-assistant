import type { InstagramLead, InstagramOutreachSettings } from '../types/instagram';
import { isAgeUnknown } from './buildInstagramDm';

/**
 * ChatGPT / Claude 等にコピペして使う「プロンプト」を組み立てる純関数群。
 * AI APIは呼ばない。外部通信・副作用なし。自動送信もしない。
 */

export type ReplyMode = '返信への返答' | '追いDM（返信停止時）' | '整理文（1週間返信なし）';

export const REPLY_MODES: ReplyMode[] = [
  '返信への返答',
  '追いDM（返信停止時）',
  '整理文（1週間返信なし）',
];

/** どのプロンプトにも必ず入れる安全・倫理ルール */
function safetyBlock(settings: InstagramOutreachSettings, lead: InstagramLead): string {
  const lines = [
    '## 必ず守るルール（違反する文案は出さないこと）',
    '- 対象は18歳以上のみ。年齢が確認できていない場合、来店・お店に関する話題は一切入れない',
    '- 嘘・誇張・相手の不安を煽る表現は使わない',
    '- 恋愛感情を過度に利用する表現（気を持たせる・依存させる類）は使わない',
    '- 来店を強要・催促しない。相手が迷っている/断ったら、必ず引く文面にする',
    '- 返信を急かさない。相手のペースを尊重する',
    `- 長文になりすぎない。${lead.platform}のDMとして自然な分量にする`,
  ];
  if (isAgeUnknown(lead.ageMemo)) {
    lines.push('- ★この相手は年齢未確認。来店やお店の話題は絶対に入れないこと');
  }
  const ng = settings.ngExpressions.trim();
  if (ng) {
    lines.push(`- 次のNG表現は使わない: ${ng}`);
  }
  return lines.join('\n');
}

/** 相手・自分の状況をまとめた共通コンテキスト */
function contextBlock(settings: InstagramOutreachSettings, lead: InstagramLead): string {
  const name = lead.displayName.trim() || lead.instagramId.trim() || '（名称未設定）';
  const lines = [
    '## 自分（送信者）について',
    `- 名前/活動名: ${settings.displayName.trim() || settings.username.trim() || '未設定'}`,
    `- 目的: ${settings.purpose.trim() || '未設定'}`,
    `- 文章のトーン: ${settings.dmTone.trim() || 'ていねい・親しみやすい'}`,
    '',
    '## 相手について',
    `- SNS: ${lead.platform}`,
    `- 名前: ${name}`,
    `- 地域: ${lead.regionMemo.trim() || '不明'}`,
    `- 年齢メモ: ${lead.ageMemo.trim() || '不明'}`,
    `- 興味・関心: ${lead.interestMemo.trim() || '未記入'}`,
    `- 警戒ポイント・避けている話題: ${lead.cautionNotes.trim() || '未記入'}`,
    `- 現在の温度感: ${lead.warmth}`,
    `- 来店までのステージ: ${lead.funnelStage}`,
    `- 次に送る返信の方針メモ: ${lead.nextPolicy.trim() || '未記入'}`,
  ];
  if (lead.draftDm.trim()) {
    lines.push('', '## こちらが前回送ったDM（参考）', lead.draftDm.trim());
  }
  lines.push(
    '',
    '## これまでの会話履歴（自分の送信・相手の返信・日付メモを含む）',
    lead.conversationLog.trim() || '（会話履歴メモは未記入）',
  );
  return lines.join('\n');
}

/**
 * 会話整理（要約）プロンプト。
 * 貼り付けた会話履歴から温度感・興味・警戒・接点・次の方針を整理させる。
 */
export function buildConversationSummaryPrompt(
  settings: InstagramOutreachSettings,
  lead: InstagramLead,
): string {
  return [
    `あなたは${lead.platform}のDMでの丁寧な関係づくりを支援するアシスタントです。`,
    '以下の会話履歴と相手情報を読み、状況を整理してください。文章の生成はまだ不要です。',
    '',
    contextBlock(settings, lead),
    '',
    safetyBlock(settings, lead),
    '',
    '## 出力してほしい整理（それぞれ簡潔に・根拠となる相手の発言を添えて）',
    '1. 相手の温度感（警戒あり / 少し反応あり / 温度感あり / 来店可能性高い / 返信停止気味 のどれか＋理由）',
    '2. 相手が興味を持っている話題（会話の中で反応が良かったもの）',
    '3. 相手が避けている・反応が薄い話題',
    '4. こちらへの好意 / 警戒 / 迷いのサイン',
    '5. 来店につなげる上で使える自然な接点（共通の話題・相手の予定・好みなど）',
    '6. 次に送るべき返信の方針（1〜2行で）',
    '',
    '相手の意思を尊重し、無理に来店へ誘導する前提の整理はしないでください。',
  ].join('\n');
}

/** 温度感ごとの段階指針（プロンプトに埋め込む） */
const STAGE_GUIDE = [
  '- 警戒あり: 雑談と安心感づくりに徹する。来店やお店の話はしない',
  '- 少し反応あり: 共通点や相手の興味を深掘りする。まだ誘わない',
  '- 温度感あり: 会話の流れが自然なときだけ、軽い来店導線（「タイミング合えば」程度）に触れてよい',
  '- 来店可能性高い: 相手に負担のない形で日程の候補を出す。強要はしない',
  '- 返信停止気味: 負担の少ない一言だけ。返信の催促・来店の話はしない',
].join('\n');

/**
 * 返信文案生成プロンプト。
 * 会話履歴全体を前提に、温度感に応じた3パターン＋メタ情報を出させる。
 */
export function buildReplyPrompt(
  settings: InstagramOutreachSettings,
  lead: InstagramLead,
  mode: ReplyMode,
  latestMessage: string,
): string {
  const head = [
    `あなたは${lead.platform}のDMでの自然な会話を支援するアシスタントです。`,
    '最終的な目標は、相手の意思を尊重しながら自然に「初回来店」につなげることですが、',
    'いきなり来店を迫るのではなく、現在の温度感に合った段階の文章だけを作ってください。',
  ];

  const modeInstruction: Record<ReplyMode, string> = {
    '返信への返答': [
      '## 今回の依頼',
      '相手からの最新の返信に対する「返答」を作ってください。',
      latestMessage.trim()
        ? `### 相手からの最新の返信\n${latestMessage.trim()}`
        : '（最新の返信は会話履歴の末尾を参照）',
    ].join('\n'),
    '追いDM（返信停止時）': [
      '## 今回の依頼',
      '返信が止まっている相手への「負担の少ない追いDM」を作ってください。',
      '- 1通で完結する短い文章にする',
      '- 返信を催促しない・理由を問い詰めない',
      '- 相手が返しやすい軽い話題か、返さなくても気まずくならない一言にする',
    ].join('\n'),
    '整理文（1週間返信なし）': [
      '## 今回の依頼',
      '1週間以上返信がない相手への「整理・撤退の一言」を作ってください。',
      '- 相手を責めない・重くしない',
      '- 「また気が向いたらいつでも」程度の、引き際のきれいな文章にする',
      '- これ以上の追いメッセージはしない前提で書く',
    ].join('\n'),
  };

  return [
    head.join('\n'),
    '',
    contextBlock(settings, lead),
    '',
    '## 温度感ごとの段階指針',
    STAGE_GUIDE,
    '',
    safetyBlock(settings, lead),
    '',
    modeInstruction[mode],
    '',
    '## 出力形式（必ず3パターン）',
    '次の3パターンの文案を作ってください。',
    '- パターンA: 自然で軽い返信（関係を維持する）',
    '- パターンB: 少し距離を縮める返信（共通点・興味を深める）',
    '- パターンC: 初回来店につなげる返信（現在の温度感で許される範囲の導線。温度感が低い場合は「まだ誘わない」判断でよく、その場合は代わりに関係を進める文案にして、その旨を明記する）',
    '',
    '各パターンには必ず以下を添えてください。',
    '- 文案（そのまま送れる形）',
    '- 使うべき場面',
    '- 想定している相手の温度感',
    '- リスク（相手にどう受け取られる可能性があるか）',
    '- 送信前の注意点',
    '',
    '文章は日本語で、関西の人にも自然に読める柔らかい口語にしてください。',
  ].join('\n');
}
