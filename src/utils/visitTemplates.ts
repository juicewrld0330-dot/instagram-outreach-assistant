import type { WarmthLevel } from '../types/instagram';

/**
 * 温度感別の「来店導線」テンプレート。
 * 強引な営業ではなく、相手の意思を尊重した自然な言い回しだけを載せる。
 * 表示・コピー用のみで、自動送信はしない。
 */

export interface VisitTemplateGroup {
  warmth: WarmthLevel;
  /** この温度感での基本方針 */
  hint: string;
  /** そのまま使える言い回し（相手に合わせて一言足すこと） */
  templates: string[];
}

export const VISIT_TEMPLATES: VisitTemplateGroup[] = [
  {
    warmth: '警戒あり',
    hint: 'まだ誘わない。雑談と安心感づくりに徹する段階。来店やお店の話題は出さない。',
    templates: [
      '全然急がんでいいから、気が向いたときに返してくれたら嬉しい',
      'そのへんの話、もうちょい聞きたいなと思ってた',
      '無理に続けなくて大丈夫やで。話せるときだけで',
    ],
  },
  {
    warmth: '少し反応あり',
    hint: 'まだ誘わない。共通点・興味の深掘りで距離を縮める段階。',
    templates: [
      'それめっちゃわかる。ちなみに最近ハマってるのある？',
      '今度その話ゆっくり聞かせてほしいわ',
      '好みが近い気がするから話してて楽しい',
    ],
  },
  {
    warmth: '温度感あり',
    hint: '会話の流れが自然なときだけ、軽い導線に触れてよい。返事を求めすぎない。',
    templates: [
      'もしタイミング合えば一回話しに来て',
      '無理にとは言わんけど、雰囲気だけ見に来るのもあり',
      '近く来ることあったら気軽に寄ってな',
    ],
  },
  {
    warmth: '来店可能性高い',
    hint: '相手に負担のない形で日程を出す段階。強要・締切の圧はかけない。',
    templates: [
      '予定合いそうな日あれば、軽く候補だけ出してくれたら合わせる',
      '初めてやったら緊張すると思うし、来る前に不安なことあれば聞いて',
      '来るとしたら何曜日あたりが動きやすい？合わせられるで',
    ],
  },
  {
    warmth: '返信停止気味',
    hint: '負担の少ない一言だけ。返信の催促・来店の話はしない。',
    templates: [
      '最近ばたばたしてる？無理せんでいいからね',
      'ふと思い出して連絡してみた。元気にしてたら何より',
      '返事は全然急がんから、落ち着いたらまた話そ',
    ],
  },
];

/** 指定した温度感のテンプレート群を返す（未設定なら null） */
export function templatesForWarmth(warmth: WarmthLevel): VisitTemplateGroup | null {
  return VISIT_TEMPLATES.find((g) => g.warmth === warmth) ?? null;
}
