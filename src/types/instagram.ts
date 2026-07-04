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
  '停止',
  '対象外',
  '手動アンフォロー候補',
];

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
}
