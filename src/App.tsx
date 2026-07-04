import { useEffect, useState } from 'react';
import CheckLists from './components/CheckLists';
import DataTransfer from './components/DataTransfer';
import FirstDmBuilder from './components/FirstDmBuilder';
import FollowBackImport from './components/FollowBackImport';
import LeadsList from './components/LeadsList';
import ReplyBuilder from './components/ReplyBuilder';
import SettingsForm from './components/SettingsForm';
import TodayActions from './components/TodayActions';
import type {
  FollowBackSyncRecord,
  InstagramLead,
  InstagramOutreachSettings,
} from './types/instagram';
import {
  loadFollowBackHistory,
  loadLeads,
  loadSettings,
  saveFollowBackHistory,
  saveLeads,
  saveSettings,
} from './utils/storage';

type TabKey = 'today' | 'leads' | 'dm' | 'reply' | 'checks' | 'settings';

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'today', label: '今日', icon: '📋' },
  { key: 'leads', label: '候補者', icon: '👤' },
  { key: 'dm', label: '初回DM', icon: '✉️' },
  { key: 'reply', label: '返信', icon: '💬' },
  { key: 'checks', label: '確認', icon: '🔎' },
  { key: 'settings', label: '設定', icon: '⚙️' },
];

export default function App() {
  const [settings, setSettings] = useState<InstagramOutreachSettings>(() => loadSettings());
  const [leads, setLeads] = useState<InstagramLead[]>(() => loadLeads());
  const [followBackHistory, setFollowBackHistory] = useState<FollowBackSyncRecord[]>(() =>
    loadFollowBackHistory(),
  );
  const [tab, setTab] = useState<TabKey>('today');

  // 変更のたびに localStorage へ保存する
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveLeads(leads);
  }, [leads]);

  useEffect(() => {
    saveFollowBackHistory(followBackHistory);
  }, [followBackHistory]);

  const addLead = (lead: InstagramLead) => setLeads((prev) => [lead, ...prev]);
  const updateLead = (lead: InstagramLead) =>
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? lead : l)));
  const deleteLead = (id: string) => setLeads((prev) => prev.filter((l) => l.id !== id));
  // フォロバ突合などの一括更新（差し替え後の配列をそのまま反映）
  const bulkUpdateLeads = (updated: InstagramLead[]) => setLeads(updated);
  const recordSync = (record: FollowBackSyncRecord) =>
    setFollowBackHistory((prev) => [record, ...prev]);
  const saveDraft = (leadId: string, draft: string) =>
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              draftDm: draft,
              status:
                l.status === 'フォロバあり' || l.status === 'DM送信候補'
                  ? 'DM作成済み'
                  : l.status,
            }
          : l,
      ),
    );

  const importData = (
    s: InstagramOutreachSettings,
    l: InstagramLead[],
    h: FollowBackSyncRecord[],
  ) => {
    setSettings(s);
    setLeads(l);
    setFollowBackHistory(h);
  };

  return (
    <div className="safe-area-root min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col">
        {/* ヘッダー */}
        <header className="sticky top-0 z-10 border-b border-slate-700/60 bg-slate-900/90 px-4 py-3 backdrop-blur">
          <h1 className="text-base font-bold text-slate-100">Instagram集客アシスタント</h1>
          <p className="text-[11px] text-slate-400">
            記録と文章づくりの補助ツール（Instagramには接続しません）
          </p>
        </header>

        {/* 本体 */}
        <main className="flex-1 px-4 py-4 pb-24">
          {tab === 'today' && (
            <TodayActions
              leads={leads}
              settings={settings}
              lastFollowBackSyncAt={followBackHistory[0]?.syncedAt ?? null}
            />
          )}
          {tab === 'leads' && (
            <LeadsList
              leads={leads}
              onAdd={addLead}
              onUpdate={updateLead}
              onDelete={deleteLead}
            />
          )}
          {tab === 'dm' && (
            <FirstDmBuilder leads={leads} settings={settings} onSaveDraft={saveDraft} />
          )}
          {tab === 'reply' && (
            <ReplyBuilder leads={leads} settings={settings} onUpdate={updateLead} />
          )}
          {tab === 'checks' && (
            <div className="space-y-4">
              <FollowBackImport
                leads={leads}
                history={followBackHistory}
                onBulkUpdate={bulkUpdateLeads}
                onSyncApplied={recordSync}
              />
              <CheckLists leads={leads} onUpdate={updateLead} />
            </div>
          )}
          {tab === 'settings' && (
            <div className="space-y-4">
              <SettingsForm settings={settings} onSave={setSettings} />
              <DataTransfer
                settings={settings}
                leads={leads}
                followBackHistory={followBackHistory}
                onImport={importData}
              />
            </div>
          )}
        </main>

        {/* 下部タブバー（セーフエリア考慮） */}
        <nav
          className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-700/60 bg-slate-900/95 backdrop-blur"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="mx-auto flex max-w-2xl">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                  tab === t.key ? 'text-violet-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="text-lg leading-none">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
