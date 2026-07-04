import { useMemo, useState } from 'react';
import {
  FUNNEL_STAGES,
  REPLY_DRAFT_KINDS,
  SNS_PLATFORMS,
  WARMTH_LEVELS,
  type FunnelStage,
  type InstagramLead,
  type InstagramOutreachSettings,
  type ReplyDraft,
  type ReplyDraftKind,
  type SnsPlatform,
  type WarmthLevel,
} from '../types/instagram';
import { AGE_UNKNOWN_CAUTION, generateReply, isAgeUnknown } from '../utils/buildInstagramDm';
import {
  createReplyDraft,
  markAwaitingReply,
  markDmSent,
  markReplied,
  setStatus,
} from '../utils/leadActions';
import {
  buildConversationSummaryPrompt,
  buildReplyPrompt,
  REPLY_MODES,
  type ReplyMode,
} from '../utils/replyPrompt';
import { snsOpenInfo } from '../utils/snsLinks';
import { templatesForWarmth, VISIT_TEMPLATES } from '../utils/visitTemplates';
import {
  BigCopyButton,
  Button,
  Card,
  CautionList,
  CopyButton,
  Label,
  QuickChip,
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

  // やり取り中の相手を上に、それ以外も選べるように全員表示する
  const sorted = useMemo(() => {
    const active = new Set(['返信あり', '返信文作成待ち', '会話中', 'DM送信済み', '返信待ち']);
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
        <SectionTitle hint="相手を選ぶと返信ワークスペースが開きます。文章のコピーとSNSアプリを開く補助のみで、送信はすべて自分の手で行います。">
          返信ワークスペース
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
                  [{l.platform}] {l.displayName || l.instagramId || '（名称未設定）'}（{l.status}）
                </option>
              ))}
            </Select>
          </label>
        )}
      </Card>

      {selected && (
        <>
          <ProfileCard lead={selected} onUpdate={onUpdate} />
          <ConversationMemoCard lead={selected} onUpdate={onUpdate} />
          <PromptCard lead={selected} settings={settings} />
          <ReplyDraftsCard lead={selected} onUpdate={onUpdate} />
          <SendStatusCard lead={selected} onUpdate={onUpdate} />
          <VisitTemplateCard warmth={selected.warmth} />
          {/* key で相手ごとに再マウントし、簡易返信の一時入力（意図・生成結果）が他リードへ残らないようにする */}
          <SimpleReplyCard
            key={selected.id}
            settings={settings}
            latestMessage={selected.latestReply}
          />
        </>
      )}
    </div>
  );
}

/* ---------- 相手プロフィール・SNSを開く導線 ---------- */

function ProfileCard({
  lead,
  onUpdate,
}: {
  lead: InstagramLead;
  onUpdate: (lead: InstagramLead) => void;
}) {
  const open = snsOpenInfo(lead);

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <SectionTitle>相手の情報</SectionTitle>
        <StatusBadge status={lead.status} />
      </div>
      <div className="-mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label>
          <Label>SNS種別</Label>
          <Select
            value={lead.platform}
            onChange={(e) => onUpdate({ ...lead, platform: e.target.value as SnsPlatform })}
          >
            {SNS_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </label>
        <label>
          <Label>表示名</Label>
          <TextInput
            value={lead.displayName}
            onChange={(e) => onUpdate({ ...lead, displayName: e.target.value })}
          />
        </label>
        <label>
          <Label>SNS ID</Label>
          <TextInput
            value={lead.instagramId}
            onChange={(e) => onUpdate({ ...lead, instagramId: e.target.value })}
            placeholder="@なしでもOK"
          />
        </label>
        <label>
          <Label>プロフィールURL</Label>
          <TextInput
            value={lead.profileUrl}
            onChange={(e) => onUpdate({ ...lead, profileUrl: e.target.value })}
            inputMode="url"
          />
        </label>
      </div>

      <div className="mt-3">
        {open.url ? (
          <a
            href={open.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full rounded-xl bg-slate-700 px-4 py-3 text-center text-base font-bold text-slate-100 transition-colors hover:bg-slate-600"
          >
            {open.label} ↗
          </a>
        ) : (
          <p className="rounded-xl border border-slate-600 bg-slate-900/50 p-3 text-xs text-slate-300">
            {open.guidance}
          </p>
        )}
      </div>
    </Card>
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
      <SectionTitle>会話メモ（自動保存）</SectionTitle>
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

      <label className="mb-3 block">
        <Label>直近の相手の返信（貼り付け）</Label>
        <TextArea
          value={lead.latestReply}
          onChange={(e) => onUpdate({ ...lead, latestReply: e.target.value })}
          placeholder="いちばん新しい相手からのメッセージ"
          className="min-h-[60px]"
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

      {isAgeUnknown(lead.ageMemo) && (
        <div className="mt-3">
          <CautionList items={[AGE_UNKNOWN_CAUTION]} />
        </div>
      )}
    </Card>
  );
}

/* ---------- AIプロンプト生成 ---------- */

function PromptCard({
  lead,
  settings,
}: {
  lead: InstagramLead;
  settings: InstagramOutreachSettings;
}) {
  const [mode, setMode] = useState<ReplyMode>('返信への返答');

  const summaryPrompt = useMemo(
    () => buildConversationSummaryPrompt(settings, lead),
    [settings, lead],
  );
  const replyPrompt = useMemo(
    () => buildReplyPrompt(settings, lead, mode, lead.latestReply),
    [settings, lead, mode],
  );

  return (
    <Card>
      <SectionTitle hint="生成したプロンプトを ChatGPT / Claude などに貼り付けると、会話の整理や3パターンの返信文案が得られます。結果は下の「返信文案」に貼って保存してください。">
        AIプロンプト生成
      </SectionTitle>

      <label className="mb-3 block">
        <Label>作りたい文章の種類</Label>
        <Select value={mode} onChange={(e) => setMode(e.target.value as ReplyMode)}>
          {REPLY_MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
      </label>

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

/* ---------- 返信文案の保存・コピー ---------- */

const DEFAULT_DRAFT_KINDS: ReplyDraftKind[] = ['自然で軽い', '距離を縮める', '来店につなげる'];

function ReplyDraftsCard({
  lead,
  onUpdate,
}: {
  lead: InstagramLead;
  onUpdate: (lead: InstagramLead) => void;
}) {
  const updateDraft = (draft: ReplyDraft) =>
    onUpdate({
      ...lead,
      replyDrafts: lead.replyDrafts.map((d) =>
        d.id === draft.id ? { ...draft, updatedAt: new Date().toISOString() } : d,
      ),
    });

  const removeDraft = (id: string) =>
    onUpdate({ ...lead, replyDrafts: lead.replyDrafts.filter((d) => d.id !== id) });

  const addThreeSlots = () =>
    onUpdate({
      ...lead,
      replyDrafts: [...lead.replyDrafts, ...DEFAULT_DRAFT_KINDS.map((k) => createReplyDraft(k))],
    });

  const addOne = () =>
    onUpdate({ ...lead, replyDrafts: [...lead.replyDrafts, createReplyDraft('その他')] });

  return (
    <Card>
      <SectionTitle hint="AIの出力や自分で書いた文案をここに保存しておき、送るときに大きなボタンでコピーします。">
        返信文案（{lead.replyDrafts.length}件保存中）
      </SectionTitle>

      {lead.replyDrafts.length === 0 ? (
        <div className="space-y-2">
          <p className="text-sm text-slate-400">まだ文案がありません。</p>
          <Button variant="primary" onClick={addThreeSlots}>
            3パターンの入力枠を作る（軽い / 距離を縮める / 来店につなげる）
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {lead.replyDrafts.map((d, i) => (
            <DraftEditor
              key={d.id}
              index={i}
              draft={d}
              onChange={updateDraft}
              onRemove={() => removeDraft(d.id)}
            />
          ))}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={addOne}>
              文案を追加
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function DraftEditor({
  index,
  draft,
  onChange,
  onRemove,
}: {
  index: number;
  draft: ReplyDraft;
  onChange: (draft: ReplyDraft) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-600 bg-slate-900/40 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-300">文案 {index + 1}</span>
        <div className="flex items-center gap-2">
          <Select
            value={draft.kind}
            onChange={(e) => onChange({ ...draft, kind: e.target.value as ReplyDraftKind })}
            className="w-auto py-1 text-xs"
          >
            {REPLY_DRAFT_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </Select>
          <Button variant="ghost" onClick={onRemove} className="px-2 py-1 text-xs">
            削除
          </Button>
        </div>
      </div>

      <TextArea
        value={draft.text}
        onChange={(e) => onChange({ ...draft, text: e.target.value })}
        placeholder="送る文章をここに貼り付け・編集"
        className="min-h-[80px]"
      />

      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label>
          <Label>使うべき場面</Label>
          <TextInput
            value={draft.scene}
            onChange={(e) => onChange({ ...draft, scene: e.target.value })}
            placeholder="例: 雑談が続いている時"
            className="py-1.5 text-xs"
          />
        </label>
        <label>
          <Label>リスク</Label>
          <TextInput
            value={draft.risk}
            onChange={(e) => onChange({ ...draft, risk: e.target.value })}
            placeholder="例: 急ぎすぎに見える可能性"
            className="py-1.5 text-xs"
          />
        </label>
        <label>
          <Label>送信前の注意点</Label>
          <TextInput
            value={draft.caution}
            onChange={(e) => onChange({ ...draft, caution: e.target.value })}
            placeholder="例: 相手の返信ペースを確認"
            className="py-1.5 text-xs"
          />
        </label>
      </div>

      <div className="mt-3">
        <BigCopyButton text={draft.text} label={`「${draft.kind}」をコピー`} />
      </div>
    </div>
  );
}

/* ---------- 送信後のステータス更新 ---------- */

function SendStatusCard({
  lead,
  onUpdate,
}: {
  lead: InstagramLead;
  onUpdate: (lead: InstagramLead) => void;
}) {
  const setFunnel = (stage: FunnelStage) =>
    onUpdate({ ...lead, funnelStage: stage, lastActionAt: new Date().toISOString() });

  return (
    <Card>
      <SectionTitle hint="SNSアプリで手動送信したら、ここでワンタップ更新。「送信済み」は送信日時も記録します。">
        送信後のステータス更新
      </SectionTitle>
      <div className="flex flex-wrap gap-1.5">
        <QuickChip
          label="送信済み"
          active={lead.status === 'DM送信済み'}
          onClick={() => onUpdate(markDmSent(lead))}
        />
        <QuickChip
          label="返信待ち"
          active={lead.status === '返信待ち'}
          onClick={() => onUpdate(markAwaitingReply(lead))}
        />
        <QuickChip
          label="返信あり"
          active={lead.status === '返信あり'}
          onClick={() => onUpdate(markReplied(lead))}
        />
        <QuickChip
          label="返信文作成待ち"
          active={lead.status === '返信文作成待ち'}
          onClick={() => onUpdate(setStatus(lead, '返信文作成待ち'))}
        />
        <QuickChip
          label="会話中"
          active={lead.status === '会話中'}
          onClick={() => onUpdate(setStatus(lead, '会話中'))}
        />
        <QuickChip
          label="日程調整中"
          active={lead.funnelStage === '日程調整中'}
          onClick={() => setFunnel('日程調整中')}
        />
        <QuickChip
          label="初回来店予定"
          active={lead.funnelStage === '初回来店予定'}
          onClick={() => setFunnel('初回来店予定')}
        />
        <QuickChip
          label="整理済み"
          active={lead.status === '整理済み'}
          onClick={() => onUpdate(setStatus(lead, '整理済み'))}
        />
      </div>
      {lead.dmSentAt && (
        <p className="mt-2 text-xs text-slate-500">
          最終送信: {new Date(lead.dmSentAt).toLocaleString('ja-JP')}
        </p>
      )}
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
            onClick={() =>
              setGenerated(generateReply(settings, { theirMessage: latestMessage, myIntent }))
            }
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
