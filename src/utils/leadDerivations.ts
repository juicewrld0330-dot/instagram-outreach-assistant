import type { InstagramLead } from '../types/instagram';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * DM送信から7日以上返信がない状態か。
 * 過去に返信があっても「最後の送信（dmSentAt）以降に返信が無ければ」staleとする。
 */
export const isStale = (lead: InstagramLead, now = new Date()): boolean => {
  if (lead.status !== 'DM送信済み' && lead.status !== '返信待ち') return false;
  if (lead.dmSentAt === null) return false;
  const sentAt = new Date(lead.dmSentAt).getTime();
  if (Number.isNaN(sentAt)) return false;
  if (lead.repliedAt !== null && new Date(lead.repliedAt).getTime() >= sentAt) return false;
  return now.getTime() - sentAt >= SEVEN_DAYS_MS;
};

/** 手動アンフォロー候補か（表示のみ。実行は一切しない） */
export const isManualUnfollowCandidate = (lead: InstagramLead, now = new Date()): boolean =>
  isStale(lead, now) ||
  lead.status === 'フォロバなし' ||
  lead.status === '停止' ||
  lead.status === '対象外' ||
  lead.status === '手動アンフォロー候補';

/** ISO日時が「今日（ローカル）」かどうか */
function isSameLocalDay(iso: string | null, now: Date): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export interface TodayCounts {
  followedToday: number;
  dmSentToday: number;
}

/** 当日中の followedAt / dmSentAt 件数を数える */
export function countTodayActions(leads: InstagramLead[], now = new Date()): TodayCounts {
  let followedToday = 0;
  let dmSentToday = 0;
  for (const lead of leads) {
    if (isSameLocalDay(lead.followedAt, now)) followedToday++;
    if (isSameLocalDay(lead.dmSentAt, now)) dmSentToday++;
  }
  return { followedToday, dmSentToday };
}

export interface DerivedGroup {
  key: string;
  label: string;
  hint: string;
  leads: InstagramLead[];
}

/**
 * leads から「今日の手動アクション」グループを毎レンダー派生計算する。
 * ここで作った値は state に保存しない（常に leads から導出）。
 */
export function deriveActionGroups(leads: InstagramLead[], now = new Date()): DerivedGroup[] {
  const byStatus = (statuses: InstagramLead['status'][]) =>
    leads.filter((l) => statuses.includes(l.status));

  // 整理済み・停止などの終端ステータスは、ファネル/温度感ベースの「動く」グループに出さない
  const closedStatuses = new Set<InstagramLead['status']>([
    '整理済み',
    '停止',
    '対象外',
    'アンフォロー済み',
    '手動アンフォロー候補',
  ]);
  const isActive = (l: InstagramLead) => !closedStatuses.has(l.status);

  return [
    {
      key: 'followCheck',
      label: 'フォロー確認予定',
      hint: '手動でフォローを付けるか確認する相手',
      leads: byStatus(['フォロー確認予定']),
    },
    {
      key: 'waitFollowBack',
      label: 'フォロバ待ち',
      hint: 'こちらからフォロー済み。フォロバされたか手動で確認する',
      leads: leads.filter((l) => l.status === 'フォロー済み' || l.status === 'フォロバ待ち'),
    },
    {
      key: 'followBackNoDm',
      label: 'DM文案未作成',
      hint: 'フォロバあり／DM送信候補で、初回DMの文案をまだ作っていない相手',
      leads: byStatus(['フォロバあり', 'DM送信候補']),
    },
    {
      key: 'noFollowBack',
      label: 'フォロバなし',
      hint: 'フォロバが確認できなかった相手。深追いはしない',
      leads: byStatus(['フォロバなし']),
    },
    {
      key: 'dmDraftedNotSent',
      label: 'DM作成済み・未送信',
      hint: '文案はある。自分の判断で手動送信する',
      leads: byStatus(['DM作成済み']),
    },
    {
      key: 'dmSentWaiting',
      label: '送信済み・返信待ち',
      hint: '返信を待っている相手（7日以上は別枠で表示）',
      leads: leads.filter(
        (l) => (l.status === 'DM送信済み' || l.status === '返信待ち') && !isStale(l, now),
      ),
    },
    {
      key: 'repliedNeedReply',
      label: '返信あり・返信文作成待ち',
      hint: '相手から返信あり。返信文を作る',
      leads: byStatus(['返信あり', '返信文作成待ち']),
    },
    {
      key: 'talking',
      label: '会話中',
      hint: 'やり取りが続いている相手',
      leads: byStatus(['会話中']),
    },
    {
      key: 'visitReady',
      label: '来店打診できそう',
      hint: '温度感が高い・打診前の相手。自然な流れで軽く導線を出す',
      leads: leads.filter(
        (l) =>
          isActive(l) &&
          (l.funnelStage === '来店打診前' || l.warmth === '来店可能性高い') &&
          l.funnelStage !== '撤退' &&
          l.funnelStage !== '初回来店済み',
      ),
    },
    {
      key: 'scheduling',
      label: '来店打診済み・日程調整中',
      hint: '返事待ちや日程のすり合わせ中。急かさずに進める',
      leads: leads.filter(
        (l) => isActive(l) && (l.funnelStage === '来店打診済み' || l.funnelStage === '日程調整中'),
      ),
    },
    {
      key: 'visitPlanned',
      label: '初回来店予定',
      hint: '来店前の不安をフォローする一言を忘れずに',
      leads: leads.filter((l) => isActive(l) && l.funnelStage === '初回来店予定'),
    },
    {
      key: 'stalled',
      label: '返信停止気味',
      hint: '負担の少ない追いDMを検討。催促はしない',
      leads: leads.filter(
        (l) => isActive(l) && l.warmth === '返信停止気味' && l.funnelStage !== '撤退',
      ),
    },
    {
      key: 'stale',
      label: '7日以上返信なし',
      hint: 'DM送信から7日以上。深追いは避ける',
      leads: leads.filter((l) => isStale(l, now)),
    },
    {
      key: 'manualUnfollow',
      label: '手動アンフォロー候補',
      hint: '表示のみ。実行は自分で判断（自動化しない）',
      leads: leads.filter((l) => isManualUnfollowCandidate(l, now)),
    },
  ];
}
