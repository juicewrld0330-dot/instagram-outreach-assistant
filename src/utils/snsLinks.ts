import type { InstagramLead } from '../types/instagram';

/**
 * 各SNSの「プロフィールを開く」導線を組み立てる純関数。
 * 開くのは検証済みの http/https 公開プロフィールURLのみ。DM送信・自動操作は一切しない。
 */

export interface SnsOpenInfo {
  /** 開けるURL（無ければ null） */
  url: string | null;
  /** ボタン/リンクの表示ラベル */
  label: string;
  /** URLが無い場合の手動案内文（URLがあれば null） */
  guidance: string | null;
}

/** Instagramユーザー名: 英数字・ピリオド・アンダースコア、最大30文字 */
const INSTAGRAM_ID_RE = /^[A-Za-z0-9._]{1,30}$/;
/** TikTokユーザー名: 英数字・ピリオド・アンダースコア、最大24文字 */
const TIKTOK_ID_RE = /^[A-Za-z0-9._]{1,24}$/;

/**
 * profileUrl を URL として解析し、http/https のみ許可する。
 * javascript: / data: / file: / intent: や解析不能な文字列は null。
 */
export function sanitizeProfileUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  return parsed.href;
}

function cleanId(raw: string): string {
  return raw.trim().replace(/^@/, '');
}

export function snsOpenInfo(lead: InstagramLead): SnsOpenInfo {
  const safeProfileUrl = sanitizeProfileUrl(lead.profileUrl);
  const id = cleanId(lead.instagramId);
  const label = `${lead.platform}で開く`;

  if (safeProfileUrl !== null) {
    return { url: safeProfileUrl, label, guidance: null };
  }

  switch (lead.platform) {
    case 'Instagram':
      // 許可文字・長さを満たすIDだけURL化する（改行・? # / などは検索案内へ）
      if (INSTAGRAM_ID_RE.test(id)) {
        return { url: `https://www.instagram.com/${id}/`, label, guidance: null };
      }
      return { url: null, label, guidance: 'InstagramアプリでSNS IDを検索してください。' };
    case 'TikTok':
      if (TIKTOK_ID_RE.test(id)) {
        return { url: `https://www.tiktok.com/@${id}`, label, guidance: null };
      }
      return { url: null, label, guidance: 'TikTokアプリでSNS IDを検索してください。' };
    case 'YAY':
      return {
        url: null,
        label,
        guidance: id
          ? `YAYアプリを開いて「${id}」を検索してください。`
          : 'YAYアプリを開いて相手を検索してください。',
      };
    case '暇トーク':
      return {
        url: null,
        label,
        guidance: id
          ? `暇トークアプリを開いて「${id}」を検索してください。`
          : '暇トークアプリを開いて相手を検索してください。',
      };
    default:
      return {
        url: null,
        label,
        guidance: 'プロフィールURLを登録すると、ここから開けるようになります。',
      };
  }
}
