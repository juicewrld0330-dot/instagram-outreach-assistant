import { useState } from 'react';
import {
  SNS_PLATFORMS,
  type InstagramLead,
  type InstagramOutreachSettings,
  type SnsPlatform,
} from '../types/instagram';
import { isResyncRecommended, RESYNC_INTERVAL_DAYS } from '../utils/followback';
import { countTodayActions, deriveActionGroups } from '../utils/leadDerivations';
import { Card, Label, SectionTitle, Select } from './ui';

interface Props {
  leads: InstagramLead[];
  settings: InstagramOutreachSettings;
  /** 最後にフォロバ突合した日時（未実施なら null） */
  lastFollowBackSyncAt: string | null;
}

export default function TodayActions({ leads, settings, lastFollowBackSyncAt }: Props) {
  const [platform, setPlatform] = useState<SnsPlatform | 'すべて'>('すべて');

  // 毎レンダーで leads から派生計算する（state には保存しない）
  const now = new Date();
  const visible = platform === 'すべて' ? leads : leads.filter((l) => l.platform === platform);
  const groups = deriveActionGroups(visible, now);
  const { followedToday, dmSentToday } = countTodayActions(leads, now);

  const followOver = followedToday > settings.dailyFollowCheckLimit;
  const dmOver = dmSentToday > settings.dailyDmCheckLimit;

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle hint="このアプリは記録と文章づくりの補助だけを行います。フォロー・DMの操作はすべて自分の手で、Instagramアプリ側で行ってください。">
          今日の手動アクション
        </SectionTitle>

        {/* 当日の件数と上限（表示のみ・ブロックしない） */}
        <div className="grid grid-cols-2 gap-3">
          <LimitTile
            label="今日フォロー記録"
            count={followedToday}
            limit={settings.dailyFollowCheckLimit}
            over={followOver}
          />
          <LimitTile
            label="今日DM送信記録"
            count={dmSentToday}
            limit={settings.dailyDmCheckLimit}
            over={dmOver}
          />
        </div>

        {(followOver || dmOver) && (
          <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
            自分で決めた1日の目安を超えています。無理に件数を追わず、相手ごとにていねいなやり取りを優先してください。
          </div>
        )}

        {isResyncRecommended(lastFollowBackSyncAt, now) && (
          <div className="mt-3 rounded-xl border border-sky-500/40 bg-sky-500/10 p-3 text-xs leading-relaxed text-sky-100">
            {lastFollowBackSyncAt === null
              ? 'フォロバ突合がまだ一度も実行されていません。'
              : `最終フォロバ突合から${RESYNC_INTERVAL_DAYS}日以上経っています。`}
            「確認」タブでInstagramエクスポートを取り込むと、フォロバ状況を一括更新できます。
          </div>
        )}
      </Card>

      <Card>
        <label>
          <Label>SNSで絞り込み</Label>
          <Select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as SnsPlatform | 'すべて')}
          >
            <option value="すべて">すべてのSNS（{leads.length}件）</option>
            {SNS_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}（{leads.filter((l) => l.platform === p).length}件）
              </option>
            ))}
          </Select>
        </label>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.key}>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-100">{g.label}</h3>
              <span className="text-lg font-bold text-violet-300">{g.leads.length}</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{g.hint}</p>
            {g.leads.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs text-slate-300">
                {g.leads.slice(0, 6).map((l) => (
                  <li key={l.id} className="truncate">
                    ・{l.displayName || l.instagramId || '（名称未設定）'}
                    {platform === 'すべて' && (
                      <span className="ml-1 text-[10px] text-slate-500">[{l.platform}]</span>
                    )}
                  </li>
                ))}
                {g.leads.length > 6 && (
                  <li className="text-slate-500">ほか {g.leads.length - 6} 件</li>
                )}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

function LimitTile({
  label,
  count,
  limit,
  over,
}: {
  label: string;
  count: number;
  limit: number;
  over: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        over ? 'border-amber-500/60 bg-amber-500/10' : 'border-slate-600 bg-slate-900/50'
      }`}
    >
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${over ? 'text-amber-300' : 'text-slate-100'}`}>
        {count}
        <span className="ml-1 text-sm font-normal text-slate-400">/ 目安 {limit}</span>
      </p>
    </div>
  );
}
