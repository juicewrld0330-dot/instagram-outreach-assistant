import { useEffect, useState } from 'react';
import type { InstagramOutreachSettings } from '../types/instagram';
import { Button, Card, Label, SectionTitle, TextArea, TextInput } from './ui';

interface Props {
  settings: InstagramOutreachSettings;
  onSave: (settings: InstagramOutreachSettings) => void;
}

export default function SettingsForm({ settings, onSave }: Props) {
  const [draft, setDraft] = useState<InstagramOutreachSettings>(settings);
  const [savedNote, setSavedNote] = useState(false);

  // 外部（Import等）で settings が変わったらフォームに反映する
  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const set = <K extends keyof InstagramOutreachSettings>(
    key: K,
    value: InstagramOutreachSettings[K],
  ) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setSavedNote(false);
  };

  const save = () => {
    onSave({ ...draft, updatedAt: new Date().toISOString() });
    setSavedNote(true);
  };

  const numberValue = (v: number) => (Number.isFinite(v) ? String(v) : '');

  return (
    <div className="space-y-4">
      {/* ログイン情報を入力しない注記 */}
      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
        <p className="text-sm font-bold text-emerald-200">
          このアプリはInstagramに接続しません。
        </p>
        <p className="mt-1 text-xs leading-relaxed text-emerald-100">
          ログインID・パスワードは入力しないでください。ここに保存するのは、あなたが文章づくりに使うメモだけです。データはこの端末のブラウザ内（localStorage）にのみ保存されます。
        </p>
      </div>

      <Card>
        <SectionTitle>運用プロフィール設定</SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label>
            <Label>表示名</Label>
            <TextInput value={draft.displayName} onChange={(e) => set('displayName', e.target.value)} />
          </label>
          <label>
            <Label>ユーザー名（表示用メモ）</Label>
            <TextInput value={draft.username} onChange={(e) => set('username', e.target.value)} />
          </label>
          <label className="sm:col-span-2">
            <Label>自分のプロフィールURL</Label>
            <TextInput
              value={draft.profileUrl}
              onChange={(e) => set('profileUrl', e.target.value)}
              inputMode="url"
            />
          </label>
          <label className="sm:col-span-2">
            <Label>発信の目的</Label>
            <TextArea value={draft.purpose} onChange={(e) => set('purpose', e.target.value)} />
          </label>
          <label className="sm:col-span-2">
            <Label>ターゲット像メモ</Label>
            <TextArea value={draft.targetMemo} onChange={(e) => set('targetMemo', e.target.value)} />
          </label>
          <label>
            <Label>優先地域</Label>
            <TextInput
              value={draft.priorityRegion}
              onChange={(e) => set('priorityRegion', e.target.value)}
            />
          </label>
          <label>
            <Label>年齢に関する方針メモ</Label>
            <TextInput
              value={draft.ageConditionMemo}
              onChange={(e) => set('ageConditionMemo', e.target.value)}
              placeholder="例: 18歳以上が確認できる相手のみ"
            />
          </label>
          <label>
            <Label>DMのトーン</Label>
            <TextInput value={draft.dmTone} onChange={(e) => set('dmTone', e.target.value)} />
          </label>
          <label>
            <Label>NG表現（読点・改行区切り）</Label>
            <TextInput
              value={draft.ngExpressions}
              onChange={(e) => set('ngExpressions', e.target.value)}
              placeholder="例: 稼げる、絶対、簡単"
            />
          </label>
          <label>
            <Label>1日のフォロー確認の目安</Label>
            <TextInput
              type="number"
              inputMode="numeric"
              min={0}
              value={numberValue(draft.dailyFollowCheckLimit)}
              onChange={(e) => set('dailyFollowCheckLimit', Number(e.target.value) || 0)}
            />
          </label>
          <label>
            <Label>1日のDM確認の目安</Label>
            <TextInput
              type="number"
              inputMode="numeric"
              min={0}
              value={numberValue(draft.dailyDmCheckLimit)}
              onChange={(e) => set('dailyDmCheckLimit', Number(e.target.value) || 0)}
            />
          </label>
          <label className="sm:col-span-2">
            <Label>自由メモ</Label>
            <TextArea value={draft.memo} onChange={(e) => set('memo', e.target.value)} />
          </label>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Button variant="primary" onClick={save}>
            設定を保存
          </Button>
          {savedNote && <span className="text-xs text-emerald-300">保存しました</span>}
          <span className="ml-auto text-xs text-slate-500">
            最終更新: {new Date(settings.updatedAt).toLocaleString('ja-JP')}
          </span>
        </div>
      </Card>
    </div>
  );
}
