import type { LucideIcon } from 'lucide-react';
import { Recycle, Star, Wallet } from 'lucide-react';

export type BankDomain = 'virtue' | 'waste' | 'savings';

export const BANK_THEME: Record<
  BankDomain,
  {
    label: string;
    defaultUnit: string;
    icon: LucideIcon;
    solid: string;
    soft: string;
    border: string;
    borderTop: string;
    ink: string;
    accentText: string;
    iconSurface: string;
    activeTab: string;
  }
> = {
  virtue: {
    label: 'ธนาคารความดี',
    defaultUnit: 'คะแนน',
    icon: Star,
    solid: 'bg-bank-virtue text-bank-virtue-foreground',
    soft: 'bg-bank-virtue-soft text-bank-virtue-ink border-bank-virtue-border',
    border: 'border-bank-virtue-border',
    borderTop: 'border-t-bank-virtue',
    ink: 'text-bank-virtue-ink',
    accentText: 'text-bank-virtue',
    iconSurface: 'bg-bank-virtue-soft text-bank-virtue',
    activeTab: 'data-[state=active]:bg-bank-virtue data-[state=active]:text-bank-virtue-foreground',
  },
  waste: {
    label: 'ธนาคารขยะ',
    defaultUnit: 'แต้ม',
    icon: Recycle,
    solid: 'bg-bank-waste text-bank-waste-foreground',
    soft: 'bg-bank-waste-soft text-bank-waste-ink border-bank-waste-border',
    border: 'border-bank-waste-border',
    borderTop: 'border-t-bank-waste',
    ink: 'text-bank-waste-ink',
    accentText: 'text-bank-waste',
    iconSurface: 'bg-bank-waste-soft text-bank-waste',
    activeTab: 'data-[state=active]:bg-bank-waste data-[state=active]:text-bank-waste-foreground',
  },
  savings: {
    label: 'ธนาคารพอเพียง',
    defaultUnit: 'บาท',
    icon: Wallet,
    solid: 'bg-bank-savings text-bank-savings-foreground',
    soft: 'bg-bank-savings-soft text-bank-savings-ink border-bank-savings-border',
    border: 'border-bank-savings-border',
    borderTop: 'border-t-bank-savings',
    ink: 'text-bank-savings-ink',
    accentText: 'text-bank-savings',
    iconSurface: 'bg-bank-savings-soft text-bank-savings',
    activeTab: 'data-[state=active]:bg-bank-savings data-[state=active]:text-bank-savings-foreground',
  },
};
