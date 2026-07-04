import { useRef, useState } from 'react';
import type {
  FollowBackSyncRecord,
  InstagramLead,
  InstagramOutreachSettings,
} from '../types/instagram';
import {
  isValidFollowBackHistory,
  isValidLeads,
  isValidSettings,
  normalizeLeads,
} from '../utils/storage';
import { Button, Card, SectionTitle } from './ui';

interface Props {
  settings: InstagramOutreachSettings;
  leads: InstagramLead[];
  followBackHistory: FollowBackSyncRecord[];
  onImport: (
    settings: InstagramOutreachSettings,
    leads: InstagramLead[],
    followBackHistory: FollowBackSyncRecord[],
  ) => void;
}

interface ExportShape {
  settings: InstagramOutreachSettings;
  leads: InstagramLead[];
  followBackHistory: FollowBackSyncRecord[];
  exportedAt: string;
}

export default function DataTransfer({ settings, leads, followBackHistory, onImport }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const doExport = () => {
    const payload: ExportShape = {
      settings,
      leads,
      followBackHistory,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `instagram-outreach-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setMessage({ kind: 'ok', text: `エクスポートしました（候補者 ${leads.length}件）。` });
  };

  const onFileSelected = async (file: File) => {
    setMessage(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setMessage({ kind: 'error', text: 'JSONとして読み込めませんでした。ファイルが壊れている可能性があります。' });
      return;
    }

    if (typeof parsed !== 'object' || parsed === null) {
      setMessage({ kind: 'error', text: '形式が不正です（オブジェクトではありません）。' });
      return;
    }
    const obj = parsed as Record<string, unknown>;

    if (!isValidSettings(obj.settings)) {
      setMessage({ kind: 'error', text: 'settings の形式が不正です。取り込みを中止しました。' });
      return;
    }
    if (!isValidLeads(obj.leads)) {
      setMessage({ kind: 'error', text: 'leads の形式が不正です。取り込みを中止しました。' });
      return;
    }

    const incoming = obj.leads;
    if (
      !window.confirm(
        `現在のデータを上書きします。\n（現在: 候補者 ${leads.length}件 → 取り込み: ${incoming.length}件）\nよろしいですか？`,
      )
    ) {
      return;
    }

    // 旧バックアップには followBackHistory が無いので、その場合は空で取り込む
    const history = isValidFollowBackHistory(obj.followBackHistory) ? obj.followBackHistory : [];
    // 旧形式のリードは会話メモ系フィールドを既定値で補完する
    onImport(obj.settings, normalizeLeads(incoming), history);
    setMessage({ kind: 'ok', text: `インポートしました（候補者 ${incoming.length}件）。` });
  };

  return (
    <Card>
      <SectionTitle hint="このアプリのデータ（設定＋候補者）をJSONファイルとして書き出し／取り込みします。端末の外へ自動送信はしません。">
        バックアップ（エクスポート / インポート）
      </SectionTitle>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={doExport}>
          エクスポート
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          インポート
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFileSelected(f);
            e.target.value = '';
          }}
        />
      </div>

      {message && (
        <p
          className={`mt-3 text-xs ${
            message.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {message.text}
        </p>
      )}
    </Card>
  );
}
