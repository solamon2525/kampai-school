import type { LucideIcon } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { BANK_THEME, type BankDomain } from './bank-theme';

export interface BankTabItem<T extends string = string> {
  value: T;
  label: string;
  shortLabel?: string;
  icon?: LucideIcon;
  badge?: number | string | null;
  disabled?: boolean;
}

export interface BankTabBarProps<T extends string = string> {
  value: T;
  onValueChange: (value: T) => void;
  tabs: ReadonlyArray<BankTabItem<T>>;
  bank?: BankDomain;
  ariaLabel?: string;
  className?: string;
}

export function BankTabBar<T extends string = string>({
  value,
  onValueChange,
  tabs,
  bank,
  ariaLabel = 'แท็บเมนูธนาคาร',
  className,
}: BankTabBarProps<T>) {
  const activeStyle = bank
    ? BANK_THEME[bank].activeTab
    : 'data-[state=active]:bg-primary data-[state=active]:text-primary-foreground';

  return (
    <Tabs
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      className={cn('w-full', className)}
    >
      <div className="overflow-x-auto pb-1 scrollbar-hide">
        <TabsList
          aria-label={ariaLabel}
          className="inline-flex h-auto min-w-full justify-start gap-1 rounded-xl border border-border bg-muted/70 p-1 sm:w-auto sm:min-w-0"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const showBadge =
              tab.badge !== null &&
              tab.badge !== undefined &&
              tab.badge !== 0 &&
              tab.badge !== '';

            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                disabled={tab.disabled}
                className={cn(
                  'min-h-11 shrink-0 gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-foreground/80 transition-colors sm:text-sm',
                  'hover:bg-background/70 hover:text-foreground',
                  'data-[state=active]:shadow-xs',
                  activeStyle,
                )}
              >
                {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                {tab.shortLabel ? (
                  <>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </>
                ) : (
                  <span>{tab.label}</span>
                )}
                {showBadge ? (
                  <span
                    className={cn(
                      'ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums',
                      'bg-destructive text-destructive-foreground',
                    )}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>
    </Tabs>
  );
}
