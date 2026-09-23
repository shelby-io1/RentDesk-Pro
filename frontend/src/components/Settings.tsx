import React from 'react';
import { Wallet, Bell, Calendar, Settings as SettingsIcon, AlertTriangle, Database, CheckCircle2, X, Code, Instagram } from 'lucide-react';
import { AppSettings, CURRENCIES } from '../types';
import { dataService } from '../services/dataService';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const YEARS = (() => {
  const now = new Date();
  const start = now.getFullYear() - 3;
  const arr: number[] = [];
  for (let i = 0; i <= 4; i++) arr.push(start + i);
  return arr;
})();

const monthPart = (m?: string) => {
  const parts = (m || '').split(' ');
  return parts[0] || new Date().toLocaleString('default', { month: 'long' });
};
const yearPart = (m?: string) => {
  const parts = (m || '').split(' ');
  return (parts[1] && /^\d+$/.test(parts[1])) ? parts[1] : String(new Date().getFullYear());
};

interface SettingsProps {
  settings: AppSettings;
  onSettingsChange: (newSettings: Partial<AppSettings>) => void;
}

export function Settings({ settings, onSettingsChange }: SettingsProps) {
  const [draft, setDraft] = React.useState<AppSettings>(settings);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = React.useState(false);
  const [confirmText, setConfirmText] = React.useState('');
  const [isCleared, setIsCleared] = React.useState(false);
  const [isResetStartOpen, setIsResetStartOpen] = React.useState(false);
  const [deleteSelection, setDeleteSelection] = React.useState({
    properties: true,
    tenants: true,
    rents: true,
    expenses: true,
  });

  const isDirty = JSON.stringify(draft) !== JSON.stringify(settings);

  const updateDraft = (patch: Partial<AppSettings>) =>
    setDraft(prev => ({ ...prev, ...patch }));

  const handleReset = () => setDraft(settings);

  const handleSave = () => {
    onSettingsChange(draft);
  };

  const handleClearDatabase = () => {
    dataService.clearAllData();
    setIsClearConfirmOpen(false);
    setConfirmText('');
    setIsCleared(true);
    window.setTimeout(() => setIsCleared(false), 5000);
  };

  return (
    <div className="space-y-8 animate-app-in pb-32">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary-container rounded-xl">
            <SettingsIcon size={22} className="text-on-primary-container" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Settings</h1>
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">System configuration and preferences</p>
          </div>
        </div>

        {/* Reset & Save Changes Buttons at Top Right Corner */}
        <div className="flex items-center gap-3 shrink-0">
          {isDirty && (
            <span className="text-xs font-bold text-amber-500 mr-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              Unsaved changes
            </span>
          )}
          <button
            onClick={handleReset}
            disabled={!isDirty}
            className="px-5 py-2.5 border border-outline-variant rounded-xl font-bold text-xs hover:bg-surface-container-high transition disabled:opacity-40 disabled:pointer-events-none"
          >
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!isDirty}
            className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs shadow-md hover:opacity-90 transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
          >
            Save Changes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Localization Section */}
        <div className="bg-surface-container-low rounded-2xl border border-outline-variant p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-outline-variant/50">
            <div className="p-2 bg-surface-container-highest rounded-lg">
              <Wallet size={18} />
            </div>
            <h2 className="text-sm font-bold uppercase tracking-widest">Localization</h2>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest pl-1">System Currency</label>
            <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-surface-container-highest rounded-lg">
                  <Wallet size={18} />
                </div>
                <span className="font-bold text-sm">Currency</span>
              </div>
              <select
                value={draft.currency}
                onChange={(e) => updateDraft({ currency: e.target.value })}
                className="w-full bg-surface-container-high border border-outline-variant rounded-lg px-3 py-2.5 text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition cursor-pointer"
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.name} ({c.symbol})</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Date Format Section */}
        <div className="bg-surface-container-low rounded-2xl border border-outline-variant p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-outline-variant/50">
            <div className="p-2 bg-surface-container-highest rounded-lg">
              <Calendar size={18} />
            </div>
            <h2 className="text-sm font-bold uppercase tracking-widest">Date &amp; Range</h2>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest pl-1">Date Format</label>
              <select
                value={draft.dateFormat}
                onChange={(e) => updateDraft({ dateFormat: e.target.value as any })}
                className="w-full p-4 bg-surface-container-low rounded-xl border border-outline-variant text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest pl-1">Dashboard Range</label>
              <select
                value={draft.dashboardRange}
                onChange={(e) => updateDraft({ dashboardRange: e.target.value as any })}
                className="w-full p-4 bg-surface-container-low rounded-xl border border-outline-variant text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition"
              >
                <option value="This Month">This Month</option>
                <option value="6 Months">6 Months</option>
                <option value="This Year">This Year</option>
                <option value="All Time">All Time</option>
              </select>
            </div>
          </div>
        </div>

        {/* App Start Month Section */}
        <div className="bg-surface-container-low rounded-2xl border border-outline-variant p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-outline-variant/50">
            <div className="p-2 bg-surface-container-highest rounded-lg">
              <Calendar size={18} />
            </div>
            <h2 className="text-sm font-bold uppercase tracking-widest">Rent Cycle Start</h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest pl-1">
                First Month of the App
              </label>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={monthPart(draft.appStartMonth)}
                  onChange={(e) => updateDraft({ appStartMonth: `${e.target.value} ${yearPart(draft.appStartMonth)}` })}
                  className="w-full p-3 bg-surface-container-low rounded-xl border border-outline-variant text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition"
                >
                  {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <select
                  value={yearPart(draft.appStartMonth)}
                  onChange={(e) => updateDraft({ appStartMonth: `${monthPart(draft.appStartMonth)} ${e.target.value}` })}
                  className="w-full p-3 bg-surface-container-low rounded-xl border border-outline-variant text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none transition"
                >
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <p className="text-[10px] text-on-surface-variant font-medium leading-relaxed pl-1">
                This is the earliest month of the rent record. The rent section will not go before it,
                and invoices are generated from this month onward. The first month starts with no credits or dues.
              </p>
            </div>

            <button
              onClick={() => { setConfirmText(''); setIsResetStartOpen(true); }}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-error/40 bg-error/5 text-error font-bold text-xs hover:bg-error/10 transition"
            >
              <AlertTriangle size={15} /> Reset Ledger to Start Month
            </button>
            <p className="text-[10px] text-on-surface-variant font-medium pl-1">
              Deletes all rent records before the first month and clears every tenant's credit to zero (clean slate).
            </p>
          </div>
        </div>

        {/* Contract Alerts Section */}
        <div className="bg-surface-container-low rounded-2xl border border-outline-variant p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-outline-variant/50">
            <div className="p-2 bg-surface-container-highest rounded-lg">
              <Bell size={18} />
            </div>
            <h2 className="text-sm font-bold uppercase tracking-widest">Contract Expiry Alerts</h2>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => updateDraft({ alertSevenDays: !draft.alertSevenDays })}
              className="w-full flex justify-between items-center p-4 bg-surface-container-low rounded-xl border border-outline-variant hover:border-primary transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-surface-container-highest rounded-lg group-hover:text-primary transition-colors">
                  <Bell size={18} />
                </div>
                <span className="text-sm font-bold text-on-surface group-hover:text-primary">7 days before expiry</span>
              </div>
              <div className={`w-11 h-6 rounded-full relative transition-colors ${draft.alertSevenDays ? 'bg-primary' : 'bg-outline-variant'}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-[left,right] ${draft.alertSevenDays ? 'right-1' : 'left-1'}`}></div>
              </div>
            </button>

            <div className="h-px bg-outline-variant/30" />

            <button
              onClick={() => updateDraft({ alertThirtyDays: !draft.alertThirtyDays })}
              className="w-full flex justify-between items-center p-4 bg-surface-container-low rounded-xl border border-outline-variant hover:border-primary transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-surface-container-highest rounded-lg group-hover:text-primary transition-colors">
                  <Bell size={18} />
                </div>
                <span className="text-sm font-bold text-on-surface group-hover:text-primary">30 days before expiry</span>
              </div>
              <div className={`w-11 h-6 rounded-full relative transition-colors ${draft.alertThirtyDays ? 'bg-primary' : 'bg-outline-variant'}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-[left,right] ${draft.alertThirtyDays ? 'right-1' : 'left-1'}`}></div>
              </div>
            </button>

            <div className="h-px bg-outline-variant/30" />

            <button
              onClick={() => updateDraft({ alertSixtyDays: !draft.alertSixtyDays })}
              className="w-full flex justify-between items-center p-4 bg-surface-container-low rounded-xl border border-outline-variant hover:border-primary transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-surface-container-highest rounded-lg group-hover:text-primary transition-colors">
                  <Bell size={18} />
                </div>
                <span className="text-sm font-bold text-on-surface group-hover:text-primary">60 days before expiry</span>
              </div>
              <div className={`w-11 h-6 rounded-full relative transition-colors ${draft.alertSixtyDays ? 'bg-primary' : 'bg-outline-variant'}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-[left,right] ${draft.alertSixtyDays ? 'right-1' : 'left-1'}`}></div>
              </div>
            </button>

            <div className="h-px bg-outline-variant/30" />

            <button
              onClick={() => updateDraft({ alertNinetyDays: !draft.alertNinetyDays })}
              className="w-full flex justify-between items-center p-4 bg-surface-container-low rounded-xl border border-outline-variant hover:border-primary transition group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-surface-container-highest rounded-lg group-hover:text-primary transition-colors">
                  <Bell size={18} />
                </div>
                <span className="text-sm font-bold text-on-surface group-hover:text-primary">90 days before expiry</span>
              </div>
              <div className={`w-11 h-6 rounded-full relative transition-colors ${draft.alertNinetyDays ? 'bg-primary' : 'bg-outline-variant'}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-[left,right] ${draft.alertNinetyDays ? 'right-1' : 'left-1'}`}></div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* About & Developer Section */}
      <div className="bg-surface-container-low rounded-2xl border border-outline-variant p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-outline-variant/50">
          <div className="p-2 bg-primary/10 text-primary rounded-lg">
            <Code size={18} />
          </div>
          <h2 className="text-sm font-bold uppercase tracking-widest">About &amp; Developer Info</h2>
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-4 bg-surface-container-lowest rounded-xl border border-outline-variant/60">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center font-black text-base shadow-md shrink-0">
              SK
            </div>
            <div>
              <h3 className="font-extrabold text-base text-on-surface">RentDesk Pro Management Suite</h3>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Designed &amp; Developed by <span className="font-bold text-primary">Shahid Zahoor Khan</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://instagram.com/shahi.khan.io1"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:scale-105 active:scale-95"
            >
              <Instagram size={16} />
              <span>@shahi.khan.io1</span>
            </a>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-2xl border border-error/40 bg-error/5 p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-error/20">
          <div className="p-2 bg-error/10 rounded-lg text-error">
            <AlertTriangle size={18} />
          </div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-error">Danger Zone &mdash; Selective Data Wipe</h2>
        </div>

        {isCleared && (
          <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl animate-in fade-in">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <p className="text-xs font-bold text-emerald-700">Selected data has been permanently cleared.</p>
          </div>
        )}

        <div className="space-y-4">
          <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
            Select data categories you wish to permanently delete:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { key: 'properties', label: 'Properties', desc: 'All property profiles' },
              { key: 'tenants', label: 'Tenants', desc: 'All active & past tenants' },
              { key: 'rents', label: 'Rent Ledgers', desc: 'All rent payment records' },
              { key: 'expenses', label: 'Expenses', desc: 'All expense entries' },
            ].map(item => (
              <label
                key={item.key}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition select-none ${
                  deleteSelection[item.key as keyof typeof deleteSelection]
                    ? 'border-error bg-error/10 text-on-surface ring-1 ring-error/30'
                    : 'border-outline-variant/60 bg-surface-container-lowest hover:border-outline-variant'
                }`}
              >
                <input
                  type="checkbox"
                  checked={deleteSelection[item.key as keyof typeof deleteSelection]}
                  onChange={e => setDeleteSelection(prev => ({ ...prev, [item.key]: e.target.checked }))}
                  className="mt-0.5 rounded border-outline-variant text-error focus:ring-error w-4 h-4 cursor-pointer"
                />
                <div>
                  <span className="block text-xs font-extrabold text-on-surface">{item.label}</span>
                  <span className="block text-[10px] font-medium text-on-surface-variant mt-0.5">{item.desc}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-error/15">
            <p className="text-xs text-on-surface-variant font-medium">
              Selected categories will be permanently erased. System configuration and settings will be preserved.
            </p>
            <button
              disabled={!Object.values(deleteSelection).some(Boolean)}
              onClick={() => { setConfirmText(''); setIsClearConfirmOpen(true); }}
              className="shrink-0 px-5 py-2.5 bg-error text-white rounded-xl font-bold text-xs shadow-md hover:opacity-90 transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
            >
              <Database size={15} /> Clear Selected Data...
            </button>
          </div>
        </div>
      </div>

      {/* Clear Data Confirmation Modal */}
      {isClearConfirmOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-2xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden">
            <div className="p-6 border-b border-error/20 bg-error/5 flex items-start gap-3">
              <div className="p-2.5 bg-error/10 text-error rounded-xl shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-error">Confirm Selective Data Deletion</h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  You are about to permanently delete the following selected categories:
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {Object.entries(deleteSelection)
                    .filter(([_, enabled]) => enabled)
                    .map(([key]) => (
                      <span key={key} className="px-2 py-0.5 bg-error text-white text-[10px] font-extrabold uppercase rounded-md tracking-wider">
                        {key}
                      </span>
                    ))}
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                  Type <span className="text-error">DELETE</span> to confirm
                </label>
                <input
                  autoFocus
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full border border-outline-variant rounded-lg px-4 py-3 text-sm font-bold tracking-widest outline-none focus:border-error focus:ring-2 focus:ring-error/20 transition"
                />
              </div>
              <div className="flex gap-3 justify-end pt-1">
                <button
                  onClick={() => setIsClearConfirmOpen(false)}
                  className="px-5 py-2.5 border border-outline-variant rounded-lg font-bold text-sm hover:bg-surface-container-high transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    dataService.clearSelectedData(deleteSelection);
                    setIsClearConfirmOpen(false);
                    setConfirmText('');
                    setIsCleared(true);
                    window.setTimeout(() => setIsCleared(false), 5000);
                  }}
                  disabled={confirmText !== 'DELETE'}
                  className="px-5 py-2.5 bg-error text-white rounded-lg font-bold text-sm shadow-md hover:opacity-90 transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2"
                >
                  <X size={15} /> Permanently Delete Selected
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset to Start Month Confirmation Modal */}
      {isResetStartOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-2xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden">
            <div className="p-6 border-b border-error/20 bg-error/5 flex items-start gap-3">
              <div className="p-2.5 bg-error/10 text-error rounded-xl shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-error">Reset Ledger to Start Month?</h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  This will delete every rent record <b>before {monthPart(draft.appStartMonth)} {yearPart(draft.appStartMonth)}</b>{' '}
                  and set all tenants' credit back to zero, giving a clean slate from the first month.
                </p>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex gap-3 justify-end pt-1">
                <button
                  onClick={() => setIsResetStartOpen(false)}
                  className="px-5 py-2.5 border border-outline-variant rounded-lg font-bold text-sm hover:bg-surface-container-high transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onSettingsChange(draft);
                    dataService.resetToStartMonth(`${monthPart(draft.appStartMonth)} ${yearPart(draft.appStartMonth)}`);
                    setIsResetStartOpen(false);
                    setIsCleared(true);
                    window.setTimeout(() => setIsCleared(false), 5000);
                  }}
                  className="px-5 py-2.5 bg-error text-white rounded-lg font-bold text-sm shadow-md hover:opacity-90 transition active:scale-95 flex items-center gap-2"
                >
                  <X size={15} /> Reset Ledger
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
