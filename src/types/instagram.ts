// 「DM文案未作成」は フォロバあり/DM送信候補 かつ 文案なし、「7日以上返信なし」は
// dmSentAt からの経過日数で導出する（保存するとズレるためステータスにはしない）。
export type LeadStatus =
  | '候補'
  | 'フォロー確認予定'
  | 'フォロー済み'
  | 'フォロバ待ち'
  | 'フォロバあり'
  | 'フォロバなし'
  | 'DM送信候補'
  | 'DM作成済み'
  | 'DM送信済み'
  | '返信あり'
  | '返信文作成待ち'
  | '会話中'
  | '確認済み'
  | '保留'
  | 'アンフォロー済み'
  | '停止'
  | '対象外'
  | '手動アンフォロー候補';

export const LEAD_STATUSES: LeadStatus[] = [
  '候補',
  'フォロー確認予定',
  'フォロー済み',
  'フォロバ待ち',
  'フォロバあり',
  'フォロバなし',
  'DM送信候補',
  'DM作成済み',
  'DM送信済み',
  '返信あり',
  '返信文作成待ち',
  '会話中',
  '確認済み',
  '保留',
  'アンフォロー済み',
  '停止',
  '対象外',
  '手動アンフォロー候補',
];

/** 相手の温度感（来店可能性の判断軸を兼ねる） */
export type WarmthLevel =
  | '未設定'
  | '警戒あり'
  | '少し反応あり'
  | '温度感あり'
  | '来店可能性高い'
  | '返信停止気味';

export const WARMTH_LEVELS: WarmthLevel[] = [
  '未設定',
  '警戒あり',
  '少し反応あり',
  '温度感あり',
  '来店可能性高い',
  '返信停止気味',
];

/** 初回来店までのステージ */
export type FunnelStage =
  | '未設定'
  | '雑談中'
  | '関係構築中'
  | '来店打診前'
  | '来店打診済み'
  | '日程調整中'
  | '初回来店予定'
  | '初回来店済み'
  | '撤退';

export const FUNNEL_STAGES: FunnelStage[] = [
  '未設定',
  '雑談中',
  '関係構築中',
  '来店打診前',
  '来店打診済み',
  '日程調整中',
  '初回来店予定',
  '初回来店済み',
  '撤退',
];

/** フォロバ突合を実行した履歴（新しい順に保存） */
export interface FollowBackSyncRecord {
  syncedAt: string;
  followersCount: number;
  /** following.json も読み込んだ突合だったか */
  withFollowing: boolean;
  followBackApplied: number;
  noFollowBackApplied: number;
}

export interface InstagramOutreachSettings {
  displayName: string;
  username: string;
  profileUrl: string;
  purpose: string;
  targetMemo: string;
  priorityRegion: string;
  ageConditionMemo: string;
  dmTone: string;
  ngExpressions: string;
  dailyFollowCheckLimit: number;
  dailyDmCheckLimit: number;
  memo: string;
  updatedAt: string;
}

export interface InstagramLead {
  id: string;
  displayName: string;
  instagramId: string;
  profileUrl: string;
  regionMemo: string;
  ageMemo: string;
  interestMemo: string;
  status: LeadStatus;
  createdAt: string;
  lastActionAt: string | null;
  followedAt: string | null;
  followBackAt: string | null;
  dmSentAt: string | null;
  repliedAt: string | null;
  draftDm: string;
  memo: string;
  /* ---- 会話メモ（v2で追加。旧データは storage.ts の normalizeLead が既定値で補完する） ---- */
  /** これまでのDM会話の貼り付け・時系列メモ */
  conversationLog: string;
  /** 相手の警戒ポイント・避けている話題 */
  cautionNotes: string;
  /** 相手の温度感（来店可能性を兼ねる） */
  warmth: WarmthLevel;
  /** 次に送るべき返信の方針メモ */
  nextPolicy: string;
  /** 初回来店までのステージ */
  funnelStage: FunnelStage;
}
