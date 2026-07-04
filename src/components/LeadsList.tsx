import { useMemo, useState } from 'react';
import {
  LEAD_STATUSES,
  SNS_PLATFORMS,
  type InstagramLead,
  type LeadStatus,
  type SnsPlatform,
} from '../types/instagram';
import type { NewLeadInput } from '../utils/leadActions';
import {
  createLead,
  markDmSent,
  markFollowBack,
  markFollowed,
  markNoFollowBack,
  markReplied,
  setStatus,
} from '../utils/leadActions';
import { snsOpenInfo } from '../utils/snsLinks';
import {
  Button,
  Card,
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
  onAdd: (lead: InstagramLead) => void;
  onUpdate: (lead: InstagramLead) => void;
  onDelete: (id: string) => void;
}

const emptyForm: NewLeadInput = {
  displayName: '',
  instagramId: '',
  profileUrl: '',
  regionMemo: '',
  ageMemo: '',
  interestMemo: '',
  status: '候補',
  memo: '',
  platform: 'Instagram',
};

export default function LeadsList({ leads, onAdd, onUpdate, onDelete }: Props) {
  const [form, setForm] = useState<NewLeadInput>(emptyForm);
  const [filter, setFilter] = useState<LeadStatus | 'すべて'>('すべて');
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads
      .filter((l) => (filter === 'すべて' ? true : l.status === filter))
      .filter((l) => {
        if (!q) return true;
        return (
          l.displayName.toLowerCase().includes(q) ||
          l.instagramId.toLowerCase().includes(q) ||
          l.regionMemo.toLowerCase().includes(q) ||
          l.interestMemo.toLowerCase().includes(q) ||
          l.memo.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [leads, filter, query]);

  const canAdd = form.displayName.trim() !== '' || form.instagramId.trim() !== '';

  const submitAdd = () => {
    if (!canAdd) return;
    onAdd(createLead(form));
    setForm(emptyForm);
  };

  return (
    <div className="space-y-4">
      {/* 追加フォーム */}
      <Card>
        <SectionTitle hint="表示名かInstagram IDのどちらかは入力してください。">
          候補者を追加
        </SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label>
            <Label>SNS種別</Label>
            <Select
              value={form.platform}
              onChange={(e) => setForm({ ...form, platform: e.target.value as SnsPlatform })}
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
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              placeholder="例: あやか"
            />
          </label>
          <label>
            <Label>SNS ID</Label>
            <TextInput
              value={form.instagramId}
              onChange={(e) => setForm({ ...form, instagramId: e.target.value })}
              placeholder="@なしでもOK"
            />
          </label>
          <label className="sm:col-span-2">
            <Label>プロフィールURL</Label>
            <TextInput
              value={form.profileUrl}
              onChange={(e) => setForm({ ...form, profileUrl: e.target.value })}
              placeholder="https://www.instagram.com/..."
              inputMode="url"
            />
          </label>
          <label>
            <Label>地域メモ</Label>
            <TextInput
              value={form.regionMemo}
              onChange={(e) => setForm({ ...form, regionMemo: e.target.value })}
              placeholder="例: 東京 / 関西"
            />
          </label>
          <label>
            <Label>年齢メモ</Label>
            <TextInput
              value={form.ageMemo}
              onChange={(e) => setForm({ ...form, ageMemo: e.target.value })}
              placeholder="不明なら空欄でOK"
            />
          </label>
          <label className="sm:col-span-2">
            <Label>興味・関心メモ</Label>
            <TextInput
              value={form.interestMemo}
              onChange={(e) => setForm({ ...form, interestMemo: e.target.value })}
              placeholder="例: カフェ巡り / 副業"
            />
          </label>
          <label>
            <Label>初期ステータス</Label>
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}
            >
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </label>
          <label className="sm:col-span-2">
            <Label>メモ</Label>
            <TextArea
              value={form.memo}
              onChange={(e) => setForm({ ...form, memo: e.target.value })}
              placeholder="自由記入"
            />
          </label>
        </div>
        <div className="mt-3">
          <Button variant="primary" onClick={submitAdd} disabled={!canAdd}>
            候補者を追加
          </Button>
        </div>
      </Card>

      {/* フィルタ・検索 */}
      <Card>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label>
            <Label>ステータスで絞り込み</Label>
            <Select
              value={filter}
              onChange={(e) => setFilter(e.target.value as LeadStatus | 'すべて')}
            >
              <option value="すべて">すべて（{leads.length}件）</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </label>
          <label>
            <Label>テキスト検索</Label>
            <TextInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="名前・ID・地域・興味・メモ"
            />
          </label>
        </div>
        <p className="mt-2 text-xs text-slate-400">{filtered.length}件を表示中</p>
      </Card>

      {/* 一覧 */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <Card>
            <p className="text-sm text-slate-400">該当する候補者がいません。</p>
          </Card>
        )}
        {filtered.map((lead) =>
          editingId === lead.id ? (
            <EditRow
              key={lead.id}
              lead={lead}
              onSave={(updated) => {
                onUpdate(updated);
                setEditingId(null);
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <LeadRow
              key={lead.id}
              lead={lead}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onEdit={() => setEditingId(lead.id)}
            />
          ),
        )}
      </div>
    </div>
  );
}

function LeadRow({
  lead,
  onUpdate,
  onDelete,
  onEdit,
}: {
  lead: InstagramLead;
  onUpdate: (lead: InstagramLead) => void;
  onDelete: (id: string) => void;
  onEdit: () => void;
}) {
  const confirmDelete = () => {
    const name = lead.displayName || lead.instagramId || 'この候補者';
    if (window.confirm(`${name} を削除します。よろしいですか？`)) {
      onDelete(lead.id);
    }
  };

  const open = snsOpenInfo(lead);

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
              {lead.platform}
            </span>
            <span className="font-bold text-slate-100">
              {lead.displayName || lead.instagramId || '（名称未設定）'}
            </span>
            <StatusBadge status={lead.status} />
          </div>
          <div className="mt-1 space-y-0.5 text-xs text-slate-400">
            {lead.instagramId && <p>ID: {lead.instagramId}</p>}
            {lead.regionMemo && <p>地域: {lead.regionMemo}</p>}
            {lead.ageMemo && <p>年齢メモ: {lead.ageMemo}</p>}
            {lead.interestMemo && <p>興味: {lead.interestMemo}</p>}
            {lead.memo && <p className="whitespace-pre-wrap">メモ: {lead.memo}</p>}
          </div>
          {open.url && (
            <a
              href={open.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs font-medium text-violet-300 underline"
            >
              プロフィールを開く ↗
            </a>
          )}
        </div>
      </div>

      {/* ステータス変更 */}
      <div className="mt-3">
        <Label>ステータス変更</Label>
        <Select
          value={lead.status}
          onChange={(e) => onUpdate(setStatus(lead, e.target.value as LeadStatus))}
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      {/* ワンタップ更新（日時記録つきの手動アクション） */}
      <div className="mt-3">
        <Label>ワンタップ更新</Label>
        <div className="flex flex-wrap gap-1.5">
          <QuickChip
            label="フォローした"
            active={lead.status === 'フォロバ待ち'}
            onClick={() => onUpdate(markFollowed(lead))}
          />
          <QuickChip
            label="フォロバあり"
            active={lead.status === 'フォロバあり'}
            onClick={() => onUpdate(markFollowBack(lead))}
          />
          <QuickChip
            label="フォロバなし"
            active={lead.status === 'フォロバなし'}
            onClick={() => onUpdate(markNoFollowBack(lead))}
          />
          <QuickChip
            label="DM送信候補"
            active={lead.status === 'DM送信候補'}
            onClick={() => onUpdate(setStatus(lead, 'DM送信候補'))}
          />
          <QuickChip
            label="DM送信済み"
            active={lead.status === 'DM送信済み'}
            onClick={() => onUpdate(markDmSent(lead))}
          />
          <QuickChip
            label="返信あり"
            active={lead.status === '返信あり'}
            onClick={() => onUpdate(markReplied(lead))}
          />
          <QuickChip
            label="会話中"
            active={lead.status === '会話中'}
            onClick={() => onUpdate(setStatus(lead, '会話中'))}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="ghost" onClick={onEdit}>
          編集
        </Button>
        <Button variant="danger" onClick={confirmDelete}>
          削除
        </Button>
      </div>
    </Card>
  );
}


function EditRow({
  lead,
  onSave,
  onCancel,
}: {
  lead: InstagramLead;
  onSave: (lead: InstagramLead) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<InstagramLead>(lead);

  return (
    <Card className="border-violet-500/50">
      <SectionTitle>候補者を編集</SectionTitle>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label>
          <Label>SNS種別</Label>
          <Select
            value={draft.platform}
            onChange={(e) => setDraft({ ...draft, platform: e.target.value as SnsPlatform })}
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
            value={draft.displayName}
            onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
          />
        </label>
        <label>
          <Label>SNS ID</Label>
          <TextInput
            value={draft.instagramId}
            onChange={(e) => setDraft({ ...draft, instagramId: e.target.value })}
          />
        </label>
        <label className="sm:col-span-2">
          <Label>プロフィールURL</Label>
          <TextInput
            value={draft.profileUrl}
            onChange={(e) => setDraft({ ...draft, profileUrl: e.target.value })}
            inputMode="url"
          />
        </label>
        <label>
          <Label>地域メモ</Label>
          <TextInput
            value={draft.regionMemo}
            onChange={(e) => setDraft({ ...draft, regionMemo: e.target.value })}
          />
        </label>
        <label>
          <Label>年齢メモ</Label>
          <TextInput
            value={draft.ageMemo}
            onChange={(e) => setDraft({ ...draft, ageMemo: e.target.value })}
          />
        </label>
        <label className="sm:col-span-2">
          <Label>興味・関心メモ</Label>
          <TextInput
            value={draft.interestMemo}
            onChange={(e) => setDraft({ ...draft, interestMemo: e.target.value })}
          />
        </label>
        <label className="sm:col-span-2">
          <Label>メモ</Label>
          <TextArea
            value={draft.memo}
            onChange={(e) => setDraft({ ...draft, memo: e.target.value })}
          />
        </label>
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          variant="primary"
          onClick={() =>
            onSave({
              ...draft,
              displayName: draft.displayName.trim(),
              instagramId: draft.instagramId.trim(),
              profileUrl: draft.profileUrl.trim(),
              regionMemo: draft.regionMemo.trim(),
              ageMemo: draft.ageMemo.trim(),
              interestMemo: draft.interestMemo.trim(),
              memo: draft.memo.trim(),
            })
          }
        >
          保存
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          キャンセル
        </Button>
      </div>
    </Card>
  );
}
