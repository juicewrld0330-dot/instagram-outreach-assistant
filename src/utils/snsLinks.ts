import type { InstagramLead } from '../types/instagram';

/**
 * 各SNSの「プロフィールを開く」導線を組み立てる純関数。
 * 開くのは公開プロフィールURLのみ。DM送信・自動操作は一切しない。
 */

export interface SnsOpenInfo {
  /** 開けるURL（無ければ null） */
  url: string | null;
  /** ボタン/リンクの表示ラベル */
  label: string;
  /** URLが無い場合の手動案内文（URLがあれば null） */
  guidance: string | null;
}

function cleanId(raw: string): string {
  return raw.trim().replace(/^@/, '');
}

export function snsOpenInfo(lead: InstagramLead): SnsOpenInfo {
  const profileUrl = lead.profileUrl.trim();
  const id = cleanId(lead.instagramId);
  const label = `${lead.platform}で開く`;

  if (profileUrl !== '') {
    return { url: profileUrl, label, guidance: null };
  }

  switch (lead.platform) {
    case 'Instagram':
      if (id !== '') {
        return { url: `https://www.instagram.com/${id}/`, label, guidance: null };
      }
      return { url: null, label, guidance: 'InstagramアプリでSNS IDを検索してください。' };
    case 'TikTok':
      if (id !== '') {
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
