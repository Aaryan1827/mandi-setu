import type { ReactNode } from 'react';
import type { Translator } from '../i18n';
import { ClipboardIcon, StoreIcon, UsersIcon } from './Icons';

export type AppTab = 'rates' | 'pool' | 'orders';

interface TabNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  t: Translator;
}

/**
 * Responsive navigation tabs: top tab bar on desktop, fixed bottom tab bar on mobile.
 */
export function TabNav({ activeTab, onSelectTab, t }: TabNavProps) {
  const tabs: ReadonlyArray<{
    id: AppTab;
    label: string;
    sublabel: string;
    icon: ReactNode;
  }> = [
    { id: 'rates', label: t('tabRates'), sublabel: t('tabRatesSub'), icon: <StoreIcon /> },
    { id: 'pool', label: t('tabPool'), sublabel: t('tabPoolSub'), icon: <UsersIcon /> },
    { id: 'orders', label: t('tabOrders'), sublabel: t('tabOrdersSub'), icon: <ClipboardIcon /> },
  ];

  return (
    <>
      {/* Desktop top tabs */}
      <nav
        aria-label="Primary navigation"
        className="mx-auto hidden max-w-5xl px-4 pt-4 sm:px-6 md:block"
      >
        <div
          role="tablist"
          className="grid grid-cols-3 gap-3 rounded-2xl bg-surface p-2 shadow-sm border border-border"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(tab.id)}
                className={`flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-base font-bold transition ${
                  active ? 'bg-brand text-surface shadow-xs' : 'text-ink hover:bg-bg'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span
                  className={`text-base font-normal ${active ? 'text-surface/85' : 'text-ink-muted'}`}
                >
                  ({tab.sublabel})
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile fixed bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface shadow-lg md:hidden"
      >
        <div role="tablist" className="grid grid-cols-3">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(tab.id)}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 border-t-4 px-2 py-1.5 text-base font-bold ${
                  active
                    ? 'border-brand bg-brand-tint text-brand'
                    : 'border-transparent text-ink-muted hover:bg-bg'
                }`}
              >
                {tab.icon}
                <span className="leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
