import { useMemo, useState } from 'react';
import type { InstagramLead, InstagramOutreachSettings } from '../types/instagram';
import { generateFirstDm } from '../utils/buildInstagramDm';
import { Button, Card, CautionList, CopyButton, Label, SectionTitle, Select } from './ui';

interface Props {
  leads: InstagramLead[];
  settings: InstagramOutreachSettings;
  onSaveDraft: (leadId: string, draft: string) => void;
}

export default function FirstDmBuilder({ leads, settings, onSaveDraft }: Props) {
  const [selectedId, setSelectedId] = useState<string>(leads[0]?.id ?? '');
  const [editable, setEditable] = useState<string>('');
  const [savedNote, setSavedNote] = useState(false);

  const selected = leads.find((l) => l.id === selectedId) ?? null;

  const result = useMemo(
    () => (selected ? generateFirstDm(settings, selected) : null),
    [selected, settings],
  );

  const regenerate = () => {
    if (result) setEditable(result.firstDm);
    setSavedNote(false);
  };

  const onSelect = (id: string) => {
    setSelectedId(id);
    setEditable('');
    setSavedNote(false);
  };

  const draftText = editable || result?.firstDm || '';

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle hint="候補者を選ぶと、設定と候補者メモからDM文案を組み立てます（ルールベース）。自動送信はしません。">
          初回DM文案を作る
        </SectionTitle>
        {leads.length === 0 ? (
          <p className="text-sm text-slate-400">
            先に「候補者」タブで相手を追加してください。
          </p>
        ) : (
          <label>
            <Label>候補者を選択</Label>
            <Select value={selectedId} onChange={(e) => onSelect(e.target.value)}>
              <option value="">選択してください</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.displayName || l.instagramId || '（名称未設定）'}（{l.status}）
                </option>
              ))}
            </Select>
          </label>
        )}
      </Card>

      {selected && result && (
        <>
          <Card>
            <div className="mb-2 flex items-center justify-between">
              <Label>初回DM文案</Label>
              <Button variant="ghost" onClick={regenerate}>
                文案を再生成
              </Button>
            </div>
            <textarea
              value={draftText}
              onChange={(e) => {
                setEditable(e.target.value);
                setSavedNote(false);
              }}
              className="min-h-[180px] w-full resize-y rounded-xl border border-slate-600 bg-slate-900/70 px-3 py-2 text-slate-100 focus:border-violet-400 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  onSaveDraft(selected.id, draftText);
                  setSavedNote(true);
                }}
              >
                この文案を保存
              </Button>
              <CopyButton text={draftText} />
              {savedNote && (
                <span className="self-center text-xs text-emerald-300">
                  候補者に保存しました
                </span>
              )}
            </div>
          </Card>

          <Card>
            <Label>軽い挨拶文</Label>
            <p className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-900/50 p-3 text-sm text-slate-200">
              {result.greeting}
            </p>
            <div className="mt-2">
              <CopyButton text={result.greeting} label="挨拶文をコピー" />
            </div>
          </Card>

          <Card>
            <Label>会話を広げる質問案</Label>
            <ul className="mt-1 space-y-2">
              {result.questions.map((q, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/50 p-2 text-sm text-slate-200"
                >
                  <span>{q}</span>
                  <CopyButton text={q} label="コピー" />
                </li>
              ))}
            </ul>
          </Card>

          <CautionList items={result.cautions} />
        </>
      )}
    </div>
  );
}
