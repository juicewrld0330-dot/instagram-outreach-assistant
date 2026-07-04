import { useMemo, useState } from 'react';
import {
  FUNNEL_STAGES,
  WARMTH_LEVELS,
  type FunnelStage,
  type InstagramLead,
  type InstagramOutreachSettings,
  type WarmthLevel,
} from '../types/instagram';
import { AGE_UNKNOWN_CAUTION, generateReply, isAgeUnknown } from '../utils/buildInstagramDm';
import {
  buildConversationSummaryPrompt,
  buildReplyPrompt,
  REPLY_MODES,
  type ReplyMode,
} from '../utils/replyPrompt';
import { templatesForWarmth, VISIT_TEMPLATES } from '../utils/visitTemplates';
import {
  Button,
  Card,
  CautionList,
  CopyButton,
  Label,
  SectionTitle,
  Select,
  StatusBadge,
  TextArea,
  TextInput,
} from './ui';

interface Props {
  leads: InstagramLead[];
  settings: InstagramOutreachSettings;
  onUpdate: (lead: InstagramLead) => void;
}

export default function ReplyBuilder({ leads, settings, onUpdate }: Props) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [mode, setMode] = useState<ReplyMode>('返信への返答');
  const [latestMessage, setLatestMessage] = useState('');

  // やり取り中の相手を上に、それ以外も選べるように全員表示する
  const sorted = useMemo(() => {
    const active = new Set(['返信あり', '返信文作成待ち', '会話中', 'DM送信済み']);
    return leads
      .slice()
      .sort((a, b) => {
        const pa = active.has(a.status) ? 0 : 1;
        const pb = active.has(b.status) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return (b.lastActionAt ?? b.createdAt).localeCompare(a.lastActionAt ?? a.createdAt);
      });
  }, [leads]);

  const selected = leads.find((l) => l.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle hint="相手を選び、会話履歴とメモを整理してから、AI用プロンプトを作ります。文章のコピーのみで、自動送信はしません。">
          返信サポート
        </SectionTitle>
        {leads.length === 0 ? (
          <p className="text-sm text-slate-400">先に「候補者」タブで相手を追加してください。</p>
        ) : (
          <label>
            <Label>相手を選択</Label>
            <Select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              <option value="">選択してください</option>
              {sorted.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.displayName || l.instagramId || '（名称未設定）'}（{l.status} / {l.funnelStage}）
                </option>
              ))}
            </Select>
          </label>
        )}
      </Card>

      {selected && (
        <>
          <ConversationMemoCard lead={selected} onUpdate={onUpdate} />
          <PromptCard
            lead={selected}
            settings={settings}
            mode={mode}
            onModeChange={setMode}
            latestMessage={latestMessage}
            onLatestMessageChange={setLatestMessage}
          />
          <VisitTemplateCard warmth={selected.warmth} />
          <SimpleReplyCard settings={settings} latestMessage={latestMessage} />
        </>
      )}
    </div>
  );
}

/* ---------- 会話メモ（リードに保存される） ---------- */

function ConversationMemoCard({
  lead,
  onUpdate,
}: {
  lead: InstagramLead;
  onUpdate: (lead: InstagramLead) => void;
}) {
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <SectionTitle>会話メモ（自動保存）</SectionTitle>
        <StatusBadge status={lead.status} />
      </div>
      <p className="-mt-2 mb-3 text-xs text-slate-400">
        入力するとこの相手のカードに保存され、プロンプトに反映されます。
      </p>

      <label className="mb-3 block">
        <Label>会話履歴の貼り付け（自分の送信・相手の返信・日付など、まとめてOK）</Label>
        <TextArea
          value={lead.conversationLog}
          onChange={(e) => onUpdate({ ...lead, conversationLog: e.target.value })}
          placeholder={'例:\n7/1 自分: はじめまして！…\n7/2 相手: ありがとうございます😊 …\n7/3 自分: …'}
          className="min-h-[160px]"
        />
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label>
          <Label>相手の興味・反応が良かった話題</Label>
          <TextInput
            value={lead.interestMemo}
            onChange={(e) => onUpdate({ ...lead, interestMemo: e.target.value })}
            placeholder="例: カフェ巡り / 猫 / 仕事の愚痴"
          />
        </label>
        <label>
          <Label>警戒ポイント・避けている話題</Label>
          <TextInput
            value={lead.cautionNotes}
            onChange={(e) => onUpdate({ ...lead, cautionNotes: e.target.value })}
            placeholder="例: 営業っぽい話に反応が薄い"
          />
        </label>
        <label>
          <Label>温度感（来店可能性）</Label>
          <Select
            value={lead.warmth}
            onChange={(e) => onUpdate({ ...lead, warmth: e.target.value as WarmthLevel })}
          >
            {WARMTH_LEVELS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </Select>
        </label>
        <label>
          <Label>来店ステージ</Label>
          <Select
            value={lead.funnelStage}
            onChange={(e) => onUpdate({ ...lead, funnelStage: e.target.value as FunnelStage })}
          >
            {FUNNEL_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </label>
        <label className="sm:col-span-2">
          <Label>次に送る返信の方針メモ</Label>
          <TextArea
            value={lead.nextPolicy}
            onChange={(e) => onUpdate({ ...lead, nextPolicy: e.target.value })}
            placeholder="例: 猫の話で盛り上がったので、その流れを続けつつ週末の予定を軽く聞く"
            className="min-h-[60px]"
          />
        </label>
      </div>

      {isAgeUnknown(lead.ageMemo) && <div className="mt-3"><CautionList items={[AGE_UNKNOWN_CAUTION]} /></div>}
    </Card>
  );
}

/* ---------- AIプロンプト生成 ---------- */

function PromptCard({
  lead,
  settings,
  mode,
  onModeChange,
  latestMessage,
  onLatestMessageChange,
}: {
  lead: InstagramLead;
  settings: InstagramOutreachSettings;
  mode: ReplyMode;
  onModeChange: (m: ReplyMode) => void;
  latestMessage: string;
  onLatestMessageChange: (v: string) => void;
}) {
  const summaryPrompt = useMemo(
    () => buildConversationSummaryPrompt(settings, lead),
    [settings, lead],
  );
  const replyPrompt = useMemo(
    () => buildReplyPrompt(settings, lead, mode, latestMessage),
    [settings, lead, mode, latestMessage],
  );

  return (
    <Card>
      <SectionTitle hint="生成したプロンプトを ChatGPT / Claude などに貼り付けると、会話の整理や3パターンの返信文案が得られます。">
        AIプロンプト生成
      </SectionTitle>

      <label className="mb-3 block">
        <Label>作りたい文章の種類</Label>
        <Select value={mode} onChange={(e) => onModeChange(e.target.value as ReplyMode)}>
          {REPLY_MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
      </label>

      {mode === '返信への返答' && (
        <label className="mb-3 block">
          <Label>相手からの最新の返信（貼り付け）</Label>
          <TextArea
            value={latestMessage}
            onChange={(e) => onLatestMessageChange(e.target.value)}
            placeholder="直近で届いたメッセージ。会話履歴に含めてある場合は空欄でもOK"
          />
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        <CopyButton text={summaryPrompt} label="① 会話整理プロンプトをコピー" />
        <CopyButton text={replyPrompt} label="② 返信文案プロンプト（3パターン）をコピー" />
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-400">
          プロンプトの中身を確認する
        </summary>
        <div className="mt-2 space-y-2">
          <Label>① 会話整理</Label>
          <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-900/70 p-3 text-[11px] leading-relaxed text-slate-300">
            {summaryPrompt}
          </pre>
          <Label>② 返信文案（3パターン）</Label>
          <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-900/70 p-3 text-[11px] leading-relaxed text-slate-300">
            {replyPrompt}
          </pre>
        </div>
      </details>
    </Card>
  );
}

/* ---------- 来店導線テンプレート ---------- */

function VisitTemplateCard({ warmth }: { warmth: WarmthLevel }) {
  const current = templatesForWarmth(warmth);

  return (
    <Card>
      <SectionTitle hint="相手の温度感に合った自然な言い回し。そのまま送らず、相手との会話に合わせて一言足してください。">
        来店導線テンプレート
      </SectionTitle>

      {current ? (
        <TemplateGroup hint={current.hint} templates={current.templates} highlight />
      ) : (
        <p className="text-sm text-slate-400">
          会話メモで温度感を設定すると、その段階に合うテンプレートを表示します。
        </p>
      )}

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-slate-400">
          すべての温度感のテンプレートを見る
        </summary>
        <div className="mt-2 space-y-3">
          {VISIT_TEMPLATES.map((g) => (
            <div key={g.warmth}>
              <p className="mb-1 text-xs font-bold text-slate-200">{g.warmth}</p>
              <TemplateGroup hint={g.hint} templates={g.templates} />
            </div>
          ))}
        </div>
      </details>
    </Card>
  );
}

function TemplateGroup({
  hint,
  templates,
  highlight = false,
}: {
  hint: string;
  templates: string[];
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        highlight ? 'border-violet-500/40 bg-violet-500/5' : 'border-slate-700 bg-slate-900/40'
      }`}
    >
      <p className="mb-2 text-xs leading-relaxed text-slate-400">{hint}</p>
      <ul className="space-y-2">
        {templates.map((t) => (
          <li key={t} className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-slate-200">{t}</span>
            <CopyButton text={t} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- ルールベースの簡易返信（オフライン用） ---------- */

function SimpleReplyCard({
  settings,
  latestMessage,
}: {
  settings: InstagramOutreachSettings;
  latestMessage: string;
}) {
  const [myIntent, setMyIntent] = useState('');
  const [generated, setGenerated] = useState<ReturnType<typeof generateReply> | null>(null);

  return (
    <Card>
      <details>
        <summary className="cursor-pointer text-sm font-bold text-slate-200">
          簡易返信文案（AIを使わないルールベース）
        </summary>
        <div className="mt-3 space-y-3">
          <label className="block">
            <Label>自分が返したい意図</Label>
            <TextArea
              value={myIntent}
              onChange={(e) => setMyIntent(e.target.value)}
              placeholder="例: お礼を伝えつつ、相手の趣味についてもう少し聞きたい"
            />
          </label>
          <Button
            variant="primary"
            onClick={() => setGenerated(generateReply(settings, { theirMessage: latestMessage, myIntent }))}
          >
            返信文案を作る
          </Button>
          {generated && (
            <>
              <p className="whitespace-pre-wrap rounded-xl bg-slate-900/50 p-3 text-sm text-slate-200">
                {generated.reply}
              </p>
              <CopyButton text={generated.reply} label="返信文をコピー" />
              <CautionList items={generated.cautions} />
            </>
          )}
        </div>
      </details>
    </Card>
  );
}
