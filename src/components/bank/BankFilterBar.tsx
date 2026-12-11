import type { ReactNode } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface BankFilterOption {
  value: string;
  label: string;
}

export interface BankFilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  classValue?: string;
  onClassChange?: (value: string) => void;
  classOptions?: ReadonlyArray<string>;
  allClassesLabel?: string;
  periodValue?: string;
  onPeriodChange?: (value: string) => void;
  periodOptions?: ReadonlyArray<BankFilterOption>;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
  showDateRange?: boolean;
  dateError?: string | null;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  extra?: ReactNode;
  className?: string;
}

const ALL_SENTINEL = 'all';

export function BankFilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'ค้นหาชื่อหรือรหัสนักเรียน…',
  classValue,
  onClassChange,
  classOptions,
  allClassesLabel = 'ทุกชั้นเรียน',
  periodValue,
  onPeriodChange,
  periodOptions,
  startDate = '',
  endDate = '',
  onDateRangeChange,
  showDateRange = false,
  dateError,
  onReset,
  hasActiveFilters = false,
  extra,
  className,
}: BankFilterBarProps) {
  return (
    <Card className={cn('border-border bg-card', className)}>
      <CardContent className="p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
          {onSearchChange !== undefined ? (
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                ค้นหา
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={search ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="min-h-11 bg-background pl-9 text-sm text-foreground"
                />
              </div>
            </div>
          ) : null}

          {onClassChange && classOptions && classOptions.length > 0 ? (
            <div className="w-full min-w-[140px] sm:w-40">
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                ชั้นเรียน
              </label>
              <Select
                value={classValue || ALL_SENTINEL}
                onValueChange={onClassChange}
              >
                <SelectTrigger className="min-h-11 bg-background text-sm text-foreground">
                  <SelectValue placeholder={allClassesLabel} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_SENTINEL}>{allClassesLabel}</SelectItem>
                  {classOptions.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {onPeriodChange && periodOptions && periodOptions.length > 0 ? (
            <div className="w-full min-w-[150px] sm:w-44">
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                ช่วงเวลา
              </label>
              <Select value={periodValue} onValueChange={onPeriodChange}>
                <SelectTrigger className="min-h-11 bg-background text-sm text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {periodOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {showDateRange && onDateRangeChange ? (
            <>
              <div className="w-full sm:w-40">
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                  ตั้งแต่วันที่
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => onDateRangeChange(e.target.value, endDate)}
                  className="min-h-11 bg-background text-sm text-foreground"
                />
              </div>
              <div className="w-full sm:w-40">
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                  ถึงวันที่
                </label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => onDateRangeChange(startDate, e.target.value)}
                  className="min-h-11 bg-background text-sm text-foreground"
                />
              </div>
            </>
          ) : null}

          {extra ? <div className="flex flex-wrap items-center gap-2">{extra}</div> : null}

          {onReset ? (
            <Button
              type="button"
              variant="outline"
              onClick={onReset}
              disabled={!hasActiveFilters}
              className="min-h-11 shrink-0 text-sm"
            >
              <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              ล้างตัวกรอง
            </Button>
          ) : null}
        </div>

        {dateError ? (
          <p role="alert" className="mt-2 text-xs font-semibold text-destructive">
            {dateError}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
