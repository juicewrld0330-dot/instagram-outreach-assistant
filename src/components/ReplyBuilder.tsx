import { useMemo, useState } from 'react';
import type { InstagramLead, InstagramOutreachSettings } from '../types/instagram';
import { generateReply } from '../utils/buildInstagramDm';
import {
  Button,
  Card,
  CautionList,
  CopyButton,
  Label,
  SectionTitle,
  Select,
  TextArea,
} from './ui';

interface Props {
  leads: InstagramLead[];
  settings: InstagramOutreachSettings;
}

export default function ReplyBuilder({ leads, settings }: Props) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [theirMessage, setTheirMessage] = useState('');
  const [myIntent, setMyIntent] = useState('');
  const [generated, setGenerated] = useState<ReturnType<typeof generateReply> | null>(null);

  const relevantLeads = useMemo(
    () => leads.filter((l) => ['DM送信済み', '返信あり', '返信文作成待ち', '会話中'].includes(l.status)),
    [leads],
  );

  const run = () => {
    setGenerated(generateReply(settings, { theirMessage, myIntent }));
  };

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle hint="相手の返信を貼り付け、自分の意図を書くと、返信文案と注意点を作ります。コピーのみで、自動送信はしません。">
          返信文案を作る
        </SectionTitle>

        {relevantLeads.length > 0 && (
          <label className="mb-3 block">
            <Label>相手（任意・記録用の参照）</Label>
            <Select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              <option value="">選択しない</option>
              {relevantLeads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.displayName || l.instagramId || '（名称未設定）'}（{l.status}）
                </option>
              ))}
            </Select>
          </label>
        )}

        <label className="mb-3 block">
          <Label>相手の返信（貼り付け）</Label>
          <TextArea
            value={theirMessage}
            onChange={(e) => setTheirMessage(e.target.value)}
            placeholder="相手から届いたメッセージをそのまま貼り付け"
          />
        </label>

        <label className="mb-3 block">
          <Label>自分が返したい意図</Label>
          <TextArea
            value={myIntent}
            onChange={(e) => setMyIntent(e.target.value)}
            placeholder="例: お礼を伝えつつ、相手の趣味についてもう少し聞きたい"
          />
        </label>

        <Button variant="primary" onClick={run}>
          返信文案を作る
        </Button>
      </Card>

      {generated && (
        <>
          <Card>
            <Label>返信文案</Label>
            <p className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-900/50 p-3 text-sm text-slate-200">
              {generated.reply}
            </p>
            <div className="mt-2">
              <CopyButton text={generated.reply} label="返信文をコピー" />
            </div>
          </Card>
          <CautionList items={generated.cautions} />
        </>
      )}
    </div>
  );
}
