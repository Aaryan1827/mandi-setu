/**
 * Responsive navigation tabs: top bar on desktop, fixed bottom bar on mobile.
 */
import type { ReactNode } from 'react';
import type { Translator } from '../i18n/index.js';
import { ClipboardIcon, StoreIcon, UsersIcon } from './Icons.js';

export type AppTab = 'rates' | 'pool' | 'orders';

interface TabNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  t: Translator;
}

interface TabDef {
  id: AppTab;
  label: string;
  sublabel: string;
  icon: ReactNode;
}

function getTabButtonClass(active: boolean, variant: 'desktop' | 'mobile'): string {
  if (variant === 'desktop') {
    return active
      ? 'flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-base font-bold transition bg-brand text-surface shadow-xs'
      : 'flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-base font-bold transition text-ink hover:bg-bg';
  }
  return active
    ? 'flex min-h-[60px] flex-col items-center justify-center gap-0.5 border-t-4 px-2 py-1.5 text-base font-bold border-brand bg-brand-tint text-brand'
    : 'flex min-h-[60px] flex-col items-center justify-center gap-0.5 border-t-4 px-2 py-1.5 text-base font-bold border-transparent text-ink-muted hover:bg-bg';
}

function TabButton({
  tab,
  active,
  variant,
  onSelect,
}: {
  tab: TabDef;
  active: boolean;
  variant: 'desktop' | 'mobile';
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onSelect}
      className={getTabButtonClass(active, variant)}
    >
      {tab.icon}
      <span className={variant === 'mobile' ? 'leading-tight' : ''}>{tab.label}</span>
      {variant === 'desktop' && (
        <span className={`text-base font-normal ${active ? 'text-surface/85' : 'text-ink-muted'}`}>
          ({tab.sublabel})
        </span>
      )}
    </button>
  );
}

/** Renders desktop top tabs and mobile bottom navigation sharing a single TabButton component. */
export function TabNav({ activeTab, onSelectTab, t }: TabNavProps) {
  const tabs: readonly TabDef[] = [
    { id: 'rates', label: t('tabRates'), sublabel: t('tabRatesSub'), icon: <StoreIcon /> },
    { id: 'pool', label: t('tabPool'), sublabel: t('tabPoolSub'), icon: <UsersIcon /> },
    { id: 'orders', label: t('tabOrders'), sublabel: t('tabOrdersSub'), icon: <ClipboardIcon /> },
  ];

  return (
    <>
      <nav
        aria-label="Primary navigation"
        className="mx-auto hidden max-w-5xl px-4 pt-4 sm:px-6 md:block"
      >
        <div
          role="tablist"
          className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-surface p-2 shadow-sm"
        >
          {tabs.map((tab) => (
            <TabButton
              key={tab.id}
              tab={tab}
              active={activeTab === tab.id}
              variant="desktop"
              onSelect={() => onSelectTab(tab.id)}
            />
          ))}
        </div>
      </nav>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface shadow-lg md:hidden"
      >
        <div role="tablist" className="grid grid-cols-3">
          {tabs.map((tab) => (
            <TabButton
              key={tab.id}
              tab={tab}
              active={activeTab === tab.id}
              variant="mobile"
              onSelect={() => onSelectTab(tab.id)}
            />
          ))}
        </div>
      </nav>
    </>
  );
}
