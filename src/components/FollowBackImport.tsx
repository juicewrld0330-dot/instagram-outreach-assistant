import { useMemo, useRef, useState } from 'react';
import type { FollowBackSyncRecord, InstagramLead } from '../types/instagram';
import {
  applyFollowBackDiff,
  diffFollowBack,
  isResyncRecommended,
  parseInstagramExport,
  RESYNC_INTERVAL_DAYS,
  type ExportKind,
} from '../utils/followback';
import { Button, Card, SectionTitle } from './ui';

interface Props {
  leads: InstagramLead[];
  history: FollowBackSyncRecord[];
  onBulkUpdate: (leads: InstagramLead[]) => void;
  onSyncApplied: (record: FollowBackSyncRecord) => void;
}

interface LoadedFile {
  fileName: string;
  usernames: string[];
}

export default function FollowBackImport({ leads, history, onBulkUpdate, onSyncApplied }: Props) {
  const followersRef = useRef<HTMLInputElement>(null);
  const followingRef = useRef<HTMLInputElement>(null);
  const [followers, setFollowers] = useState<LoadedFile | null>(null);
  const [following, setFollowing] = useState<LoadedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const onFileSelected = async (file: File, slot: ExportKind) => {
    setError(null);
    setDoneMessage(null);
    const result = parseInstagramExport(await file.text());
    if (!result.ok) {
      setError(`${file.name}: ${result.error}`);
      return;
    }
    // ラップキーからファイル種別が判別できた場合、選択スロットとの食い違いを弾く
    if (result.kind !== 'unknown' && result.kind !== slot) {
      const expected = slot === 'followers' ? 'フォロワー（followers_1.json）' : 'フォロー中（following.json）';
      const actual = result.kind === 'followers' ? 'フォロワー' : 'フォロー中';
      setError(`${file.name} は${actual}の一覧のようです。${expected}のファイルを選んでください。`);
      return;
    }
    const loaded: LoadedFile = { fileName: file.name, usernames: result.usernames };
    if (slot === 'followers') setFollowers(loaded);
    else setFollowing(loaded);
  };

  const diff = useMemo(
    () =>
      followers === null
        ? null
        : diffFollowBack(leads, followers.usernames, following?.usernames ?? null),
    [leads, followers, following],
  );

  const applyDiff = () => {
    if (!diff || !followers) return;
    const total = diff.toFollowBack.length + diff.toNoFollowBack.length;
    if (total === 0) return;
    if (
      !window.confirm(
        `リードのステータスを更新します。\n・フォロバあり: ${diff.toFollowBack.length}件\n・フォロバなし: ${diff.toNoFollowBack.length}件\nよろしいですか？`,
      )
    ) {
      return;
    }
    onBulkUpdate(applyFollowBackDiff(leads, diff));
    onSyncApplied({
      syncedAt: new Date().toISOString(),
      followersCount: followers.usernames.length,
      withFollowing: following !== null,
      followBackApplied: diff.toFollowBack.length,
      noFollowBackApplied: diff.toNoFollowBack.length,
    });
    setDoneMessage(
      `更新しました（フォロバあり ${diff.toFollowBack.length}件 / フォロバなし ${diff.toNoFollowBack.length}件）。`,
    );
  };

  const lastSync = history[0] ?? null;
  const resyncDue = isResyncRecommended(lastSync?.syncedAt ?? null);

  return (
    <Card>
      <SectionTitle hint="Instagramアプリの「アカウントセンター → 情報をダウンロード」で取得したJSONをここで読み込み、リードのフォロバ状態を一括更新します。ファイルはブラウザ内だけで処理し、外部へは送信しません。">
        フォロバ突合（公式エクスポート取り込み）
      </SectionTitle>

      {/* 最終突合とリマインド */}
      <div
        className={`mb-3 rounded-xl border p-3 text-xs leading-relaxed ${
          resyncDue
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
            : 'border-slate-600 bg-slate-900/50 text-slate-300'
        }`}
      >
        {lastSync ? (
          <p>
            最終突合: {formatDateTime(lastSync.syncedAt)}（フォロバあり {lastSync.followBackApplied}件 /
            フォロバなし {lastSync.noFollowBackApplied}件）
          </p>
        ) : (
          <p>まだ一度も突合していません。</p>
        )}
        {resyncDue && (
          <p className="mt-1 font-bold">
            そろそろ再突合のタイミングです（目安: {RESYNC_INTERVAL_DAYS}日ごと）。Instagramで新しいエクスポートをリクエストしましょう。
          </p>
        )}
      </div>

      <div className="space-y-2">
        <FileSlot
          label="① フォロワー一覧（followers_1.json）"
          required
          loaded={followers}
          onSelect={() => followersRef.current?.click()}
        />
        <FileSlot
          label="② フォロー中一覧（following.json）任意"
          loaded={following}
          onSelect={() => followingRef.current?.click()}
        />
        <p className="text-xs text-slate-400">
          ②も読み込むと「自分がフォローしている相手」だけをフォロバなし判定の対象にできます（誤判定防止）。
        </p>
      </div>

      <input
        ref={followersRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onFileSelected(f, 'followers');
          e.target.value = '';
        }}
      />
      <input
        ref={followingRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onFileSelected(f, 'following');
          e.target.value = '';
        }}
      />

      {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}

      {diff && (
        <div className="mt-3 rounded-xl border border-slate-600 bg-slate-900/50 p-3 text-xs text-slate-300">
          <p className="font-bold text-slate-100">突合プレビュー</p>
          <ul className="mt-1 space-y-0.5">
            <li>・フォロバあり に更新: {diff.toFollowBack.length}件</li>
            <li>・フォロバなし に更新: {diff.toNoFollowBack.length}件</li>
            {diff.unmatched.length > 0 && (
              <li className="text-amber-300">
                ・Instagram ID未設定で突合できない候補者: {diff.unmatched.length}件
              </li>
            )}
          </ul>
          <div className="mt-2">
            <Button
              variant="primary"
              onClick={applyDiff}
              disabled={diff.toFollowBack.length + diff.toNoFollowBack.length === 0}
            >
              リードに反映する
            </Button>
          </div>
        </div>
      )}

      {doneMessage && <p className="mt-3 text-xs text-emerald-300">{doneMessage}</p>}

      {/* 取り込み履歴（直近5件） */}
      {history.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-medium text-slate-400">
            取り込み履歴（{history.length}件）
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-slate-400">
            {history.slice(0, 5).map((h) => (
              <li key={h.syncedAt}>
                ・{formatDateTime(h.syncedAt)} — フォロワー{h.followersCount}件
                {h.withFollowing ? '（フォロー中も併用）' : ''} / フォロバあり{h.followBackApplied}件・なし
                {h.noFollowBackApplied}件
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function FileSlot({
  label,
  required = false,
  loaded,
  onSelect,
}: {
  label: string;
  required?: boolean;
  loaded: LoadedFile | null;
  onSelect: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" onClick={onSelect}>
        {label}
      </Button>
      {loaded ? (
        <span className="text-xs text-emerald-300">
          {loaded.fileName}（{loaded.usernames.length}件）
        </span>
      ) : (
        <span className="text-xs text-slate-500">{required ? '未選択（必須）' : '未選択'}</span>
      )}
    </div>
  );
}
