import type { InstagramLead } from '../types/instagram';
import { setStatus } from '../utils/leadActions';
import { isManualUnfollowCandidate, isStale } from '../utils/leadDerivations';
import { snsOpenInfo } from '../utils/snsLinks';
import { Card, QuickChip, SectionTitle, StatusBadge } from './ui';

interface Props {
  leads: InstagramLead[];
  onUpdate: (lead: InstagramLead) => void;
}

export default function CheckLists({ leads, onUpdate }: Props) {
  const now = new Date();
  const talking = leads.filter(
    (l) => l.status === '返信あり' || l.status === '返信文作成待ち' || l.status === '会話中',
  );
  const stale = leads.filter((l) => isStale(l, now));
  const noFollowBack = leads.filter((l) => l.status === 'フォロバなし');
  const unfollow = leads.filter((l) => isManualUnfollowCandidate(l, now));

  return (
    <div className="space-y-4">
      <ListCard
        title="返信あり・会話中"
        hint="いま動いているやり取り。返信の抜けがないか確認しましょう。"
        leads={talking}
        empty="対象はいません。"
      />
      <ListCard
        title="7日以上返信なし"
        hint="DM送信から7日以上返信がない相手。深追いは避けましょう。"
        leads={stale}
        empty="対象はいません。"
      />
      <ListCard
        title="フォロバなし"
        hint="フォロバが確認できなかった相手。Instagramアプリで最終確認し、下のボタンで整理してください。"
        leads={noFollowBack}
        empty="対象はいません。"
        onUpdate={onUpdate}
      />
      <ListCard
        title="手動アンフォロー候補"
        hint="表示のみです。アンフォローするかは自分で判断し、Instagramアプリ側で手動で行ってください。自動実行はしません。"
        leads={unfollow}
        empty="対象はいません。"
        warn
        onUpdate={onUpdate}
      />
    </div>
  );
}

function ListCard({
  title,
  hint,
  leads,
  empty,
  warn = false,
  onUpdate,
}: {
  title: string;
  hint: string;
  leads: InstagramLead[];
  empty: string;
  warn?: boolean;
  /** 渡すと「確認済み / 保留 / アンフォロー済み」の整理チップを表示する */
  onUpdate?: (lead: InstagramLead) => void;
}) {
  return (
    <Card className={warn ? 'border-rose-500/40' : ''}>
      <SectionTitle hint={hint}>
        {title}（{leads.length}）
      </SectionTitle>
      {leads.length === 0 ? (
        <p className="text-sm text-slate-400">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {leads.map((l) => {
            const open = snsOpenInfo(l);
            return (
            <li key={l.id} className="rounded-xl bg-slate-900/50 p-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-slate-100">
                      {l.displayName || l.instagramId || '（名称未設定）'}
                    </span>
                    <StatusBadge status={l.status} />
                  </div>
                  {l.dmSentAt && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      DM送信: {new Date(l.dmSentAt).toLocaleDateString('ja-JP')}
                    </p>
                  )}
                </div>
                {open.url && (
                  <a
                    href={open.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-violet-300 underline"
                  >
                    開く ↗
                  </a>
                )}
              </div>
              {onUpdate && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <QuickChip
                    label="確認済み"
                    active={l.status === '確認済み'}
                    onClick={() => onUpdate(setStatus(l, '確認済み'))}
                  />
                  <QuickChip
                    label="保留"
                    active={l.status === '保留'}
                    onClick={() => onUpdate(setStatus(l, '保留'))}
                  />
                  <QuickChip
                    label="アンフォロー済み"
                    active={l.status === 'アンフォロー済み'}
                    onClick={() => onUpdate(setStatus(l, 'アンフォロー済み'))}
                  />
                </div>
              )}
            </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
