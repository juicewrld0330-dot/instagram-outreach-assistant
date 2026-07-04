import { useState, type ReactNode } from 'react';
import type { LeadStatus } from '../types/instagram';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-700/60 bg-slate-800/60 p-4 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  children,
  hint,
}: {
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-bold text-slate-100">{children}</h2>
      {hint && <p className="mt-1 text-xs leading-relaxed text-slate-400">{hint}</p>}
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1 block text-xs font-medium text-slate-300">{children}</span>;
}

const inputBase =
  'w-full rounded-xl border border-slate-600 bg-slate-900/70 px-3 py-2 text-slate-100 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none';

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className = '', ...rest } = props;
  return <input {...rest} className={`${inputBase} ${className}`} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = '', ...rest } = props;
  return <textarea {...rest} className={`${inputBase} min-h-[80px] resize-y ${className}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = '', children, ...rest } = props;
  return (
    <select {...rest} className={`${inputBase} ${className}`}>
      {children}
    </select>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

const variantClass: Record<ButtonVariant, string> = {
  primary: 'bg-violet-600 text-white hover:bg-violet-500 active:bg-violet-700',
  secondary: 'bg-slate-700 text-slate-100 hover:bg-slate-600 active:bg-slate-700',
  danger: 'bg-rose-600 text-white hover:bg-rose-500 active:bg-rose-700',
  ghost: 'bg-transparent text-slate-300 hover:bg-slate-700/60 border border-slate-600',
};

export function Button({
  variant = 'secondary',
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      {...rest}
      className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${variantClass[variant]} ${className}`}
    />
  );
}

const statusColor: Record<LeadStatus, string> = {
  候補: 'bg-slate-600 text-slate-100',
  フォロー確認予定: 'bg-sky-700 text-sky-100',
  フォロー済み: 'bg-sky-600 text-sky-50',
  フォロバ待ち: 'bg-amber-700 text-amber-100',
  フォロバあり: 'bg-teal-700 text-teal-100',
  フォロバなし: 'bg-stone-600 text-stone-100',
  DM送信候補: 'bg-cyan-700 text-cyan-100',
  DM作成済み: 'bg-indigo-700 text-indigo-100',
  DM送信済み: 'bg-violet-700 text-violet-100',
  返信あり: 'bg-emerald-600 text-emerald-50',
  返信待ち: 'bg-violet-800 text-violet-100',
  返信文作成待ち: 'bg-lime-700 text-lime-100',
  会話中: 'bg-emerald-700 text-emerald-100',
  整理済み: 'bg-zinc-700 text-zinc-300',
  確認済み: 'bg-slate-600 text-slate-200',
  保留: 'bg-yellow-800 text-yellow-100',
  アンフォロー済み: 'bg-zinc-700 text-zinc-300',
  停止: 'bg-slate-700 text-slate-300',
  対象外: 'bg-slate-700 text-slate-400',
  手動アンフォロー候補: 'bg-rose-800 text-rose-100',
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[status]}`}
    >
      {status}
    </span>
  );
}

/** ワンタップ状態変更用の小型チップ（スマホの片手操作を想定した当たり判定） */
export function QuickChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={active}
      className={`rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors ${
        active
          ? 'cursor-default bg-violet-600 text-white'
          : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
      }`}
    >
      {label}
    </button>
  );
}

export function CopyButton({ text, label = 'コピー' }: { text: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      window.setTimeout(() => setState('idle'), 1500);
    } catch {
      // クリップボード非対応環境では手動コピーを案内する
      setState('failed');
      window.setTimeout(() => setState('idle'), 4000);
    }
  };
  return (
    <Button variant="secondary" onClick={onCopy} type="button">
      {state === 'copied' ? 'コピーしました' : state === 'failed' ? 'コピー失敗（文章を長押しで選択）' : label}
    </Button>
  );
}

/** スマホで押しやすい大型コピーボタン。コピー後に次の手順を案内する */
export function BigCopyButton({ text, label = '文案をコピー' }: { text: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      window.setTimeout(() => setState('idle'), 4000);
    } catch {
      setState('failed');
      window.setTimeout(() => setState('idle'), 6000);
    }
  };
  return (
    <div className="w-full">
      <button
        type="button"
        onClick={onCopy}
        disabled={text.trim() === ''}
        className="w-full rounded-xl bg-violet-600 px-4 py-3 text-base font-bold text-white transition-colors hover:bg-violet-500 active:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {state === 'copied' ? '✓ コピーしました' : state === 'failed' ? 'コピーできませんでした' : `📋 ${label}`}
      </button>
      {state === 'copied' && (
        <p className="mt-1.5 text-center text-xs font-medium text-emerald-300">
          コピーしました。次にSNSアプリで貼り付けて送信してください。
        </p>
      )}
      {state === 'failed' && (
        <p className="mt-1.5 text-center text-xs font-medium text-rose-300">
          コピーできませんでした。上の文章を長押しして選択し、手動でコピーしてください。
        </p>
      )}
    </div>
  );
}

export function CautionList({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
      <p className="mb-1 text-xs font-bold text-amber-300">送る前の注意</p>
      <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-amber-100">
        {items.map((c, i) => (
          <li key={i}>{c}</li>
        ))}
      </ul>
    </div>
  );
}
