import type { InstagramLead, InstagramOutreachSettings } from '../types/instagram';

/**
 * 初回DM・返信文を「ルールベースで」組み立てる純関数群。
 *
 * ここは将来 AI API による生成へ差し替える前提の分離ポイント。
 * どの関数も外部通信・副作用を一切持たず、入力から文字列を組み立てるだけ。
 * 自動送信は行わない（呼び出し側もコピー／保存のみ）。
 */

export interface FirstDmResult {
  /** 初回DM文案 */
  firstDm: string;
  /** 軽い挨拶文 */
  greeting: string;
  /** 会話を広げる質問案（2〜3個） */
  questions: string[];
  /** 送らない方がいい場合の注意 */
  cautions: string[];
}

export interface ReplyInput {
  /** 相手から届いた返信（貼り付け） */
  theirMessage: string;
  /** 自分が返したい意図 */
  myIntent: string;
}

export interface ReplyResult {
  /** 返信文案 */
  reply: string;
  /** 注意点 */
  cautions: string[];
}

/** 年齢が確認できない相手に必ず表示する固定文言 */
export const AGE_UNKNOWN_CAUTION =
  '年齢が確認できない相手です。18歳以上であることが確認できるまで勧誘的な内容は送らないでください';

export function isAgeUnknown(ageMemo: string): boolean {
  const trimmed = ageMemo.trim();
  return trimmed === '' || trimmed.includes('不明');
}

/** NG表現をカンマ・読点・改行区切りで配列化する */
function parseNgExpressions(raw: string): string[] {
  return raw
    .split(/[,、\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function callName(lead: InstagramLead): string {
  if (lead.displayName.trim()) return lead.displayName.trim();
  if (lead.instagramId.trim()) return lead.instagramId.trim();
  return 'はじめまして';
}

/**
 * 初回DM文案を生成する。
 * 設定（発信者情報・目的・トーン）と候補者情報（興味・地域）からルールベースで組み立てる。
 */
export function generateFirstDm(
  settings: InstagramOutreachSettings,
  lead: InstagramLead,
): FirstDmResult {
  const name = callName(lead);
  const senderName = settings.displayName.trim() || settings.username.trim();
  const interest = lead.interestMemo.trim();
  const region = lead.regionMemo.trim() || settings.priorityRegion.trim();
  const tone = settings.dmTone.trim();

  const greeting = `${name}さん、はじめまして${senderName ? `、${senderName}です` : ''}。\n投稿を拝見して思わずご連絡しました🙌`;

  const bodyLines: string[] = [];
  if (interest) {
    bodyLines.push(`${interest}に関する発信をされていて、とても素敵だなと感じました。`);
  } else {
    bodyLines.push('発信の雰囲気がとても素敵で、思わずフォローさせていただきました。');
  }
  if (settings.purpose.trim()) {
    bodyLines.push(
      `私は${settings.purpose.trim()}という思いで発信しています。もし少しでも共通点があれば、ゆるくつながれたら嬉しいです。`,
    );
  } else {
    bodyLines.push('もし良ければ、ゆるくつながっていただけたら嬉しいです。');
  }
  if (region) {
    bodyLines.push(`${region}のあたりで活動されている方とお話しできると嬉しく思っています。`);
  }

  const firstDm = `${greeting}\n\n${bodyLines.join('\n')}\n\n突然のメッセージ失礼しました。よろしければお返事いただけると嬉しいです😊`;

  const questions: string[] = [];
  if (interest) {
    questions.push(`${interest}は、どんなきっかけで始められたんですか？`);
    questions.push(`${interest}で最近いちばん楽しかったことって何ですか？`);
  } else {
    questions.push('最近いちばんハマっていることって何かありますか？');
    questions.push('お休みの日はどんなふうに過ごされていることが多いですか？');
  }
  if (region) {
    questions.push(`${region}のあたりでおすすめの場所ってありますか？`);
  }

  const cautions: string[] = [];
  if (isAgeUnknown(lead.ageMemo)) {
    cautions.push(AGE_UNKNOWN_CAUTION);
  }
  const ngHits = parseNgExpressions(settings.ngExpressions).filter((ng) =>
    firstDm.includes(ng),
  );
  if (ngHits.length > 0) {
    cautions.push(`NG表現が含まれています（${ngHits.join(' / ')}）。文面を見直してください。`);
  }
  if (tone) {
    cautions.push(`トーンは「${tone}」で。堅すぎ・馴れ馴れしすぎになっていないか送信前に読み返してください。`);
  }
  cautions.push(
    '相手が明らかに勧誘・営業を歓迎していない様子（プロフィールに「営業お断り」等）のときは送らないでください。',
  );
  cautions.push('コピー・商材の一斉送信にならないよう、相手ごとに一言足してから送ってください。');

  return { firstDm, greeting, questions, cautions };
}

/**
 * 返信文案を生成する。
 * 相手の返信と自分の意図から、ルールベースで返信文＋注意点を組み立てる。
 */
export function generateReply(
  settings: InstagramOutreachSettings,
  input: ReplyInput,
): ReplyResult {
  const their = input.theirMessage.trim();
  const intent = input.myIntent.trim();
  const tone = settings.dmTone.trim();

  const opening = their
    ? 'お返事ありがとうございます😊'
    : 'メッセージありがとうございます😊';

  const bodyLines: string[] = [];
  if (their) {
    bodyLines.push('いただいた内容、とても嬉しく拝見しました。');
  }
  if (intent) {
    bodyLines.push(intent);
  } else {
    bodyLines.push('（ここに伝えたい内容を入れてください）');
  }
  bodyLines.push('もし良ければ、この後も気軽にやり取りできたら嬉しいです。');

  const reply = `${opening}\n\n${bodyLines.join('\n')}`;

  const cautions: string[] = [];
  const questionLike = /[?？]|ですか|でしょうか|教えて/.test(their);
  if (their && questionLike) {
    cautions.push('相手が質問しています。まずその問いに具体的に答えてから、自分の話に移ってください。');
  }
  const hesitationLike = /(いそがし|忙し|また今度|興味ない|結構です|大丈夫です|遠慮)/.test(their);
  if (hesitationLike) {
    cautions.push(
      '相手が距離を取りたそうなサインがあります。追いメッセージ・勧誘は控え、引き際を大切にしてください。',
    );
  }
  const ngHits = parseNgExpressions(settings.ngExpressions).filter((ng) => reply.includes(ng));
  if (ngHits.length > 0) {
    cautions.push(`NG表現が含まれています（${ngHits.join(' / ')}）。文面を見直してください。`);
  }
  if (tone) {
    cautions.push(`トーンは「${tone}」を意識して、送信前に一度読み返してください。`);
  }
  cautions.push('長文になりすぎていないか、質問攻めになっていないかを確認してください。');

  return { reply, cautions };
}
