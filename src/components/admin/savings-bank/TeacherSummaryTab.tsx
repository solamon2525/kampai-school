import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  RefreshCw,
  Users2,
  Wallet,
} from 'lucide-react';
import {
  savingsRecorderService,
  type SavingsRecorderSummary,
} from '@/services/savings.service';
import { BankKpiStrip, type BankKpiItem } from '@/components/bank';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatBaht } from '@/lib/savings-statement';

export const TeacherSummaryTab = () => {
  const {
    data: rows = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery<SavingsRecorderSummary[]>({
    queryKey: ['savings-bank', 'recorder-summary'],
    queryFn: async () => {
      const { data, error } = await savingsRecorderService.getSummary();
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

  const totals = rows.reduce(
    (acc, r) => ({
      teachers: acc.teachers + 1,
      deposits: acc.deposits + r.deposit_count,
      withdrawals: acc.withdrawals + r.withdraw_count,
      totalDepositsAmount: acc.totalDepositsAmount + r.total_deposits,
      totalWithdrawalsAmount: acc.totalWithdrawalsAmount + r.total_withdrawals,
      netCustody: acc.netCustody + r.net_custody_balance,
    }),
    {
      teachers: 0,
      deposits: 0,
      withdrawals: 0,
      totalDepositsAmount: 0,
      totalWithdrawalsAmount: 0,
      netCustody: 0,
    },
  );

  const expectedNet = Math.round((totals.totalDepositsAmount - totals.totalWithdrawalsAmount) * 100);
  const actualNet = Math.round(totals.netCustody * 100);
  const isReconciled = expectedNet === actualNet;
  const negativeCustodians = rows.filter((r) => r.net_custody_balance < 0);

  const kpiItems: BankKpiItem[] = [
    {
      key: 'teachers',
      label: 'ครู / ผู้ดูแลที่รับฝาก',
      value: totals.teachers,
      unit: 'ท่าน',
      icon: Users2,
      bank: 'savings',
    },
    {
      key: 'deposits',
      label: 'ยอดรับฝากสะสม',
      value: formatBaht(totals.totalDepositsAmount, { suffix: '' }),
      unit: '฿',
      hint: `${totals.deposits.toLocaleString('th-TH')} ครั้ง`,
      icon: ArrowDownToLine,
      tone: 'positive',
    },
    {
      key: 'withdrawals',
      label: 'ยอดจ่ายถอนสะสม',
      value: formatBaht(totals.totalWithdrawalsAmount, { suffix: '' }),
      unit: '฿',
      hint: `${totals.withdrawals.toLocaleString('th-TH')} ครั้ง`,
      icon: ArrowUpFromLine,
      tone: 'negative',
    },
    {
      key: 'net-custody',
      label: 'เงินสดในความดูแลสุทธิ',
      value: formatBaht(totals.netCustody, { suffix: '' }),
      unit: '฿',
      hint: isReconciled ? 'ตรงกับยอดฝาก − ถอนรวม' : 'ตรวจพบส่วนต่าง กรุณาตรวจสอบ',
      icon: Wallet,
      bank: 'savings',
    },
  ];

  return (
    <div className="space-y-5">
      <BankKpiStrip
        items={kpiItems}
        bank="savings"
        columns={4}
        loading={isLoading}
        isError={isError}
        errorMessage="โหลดสรุปรายครูผู้ถือฝากไม่สำเร็จ"
        onRetry={() => void refetch()}
      />

      {!isLoading && !isError && rows.length > 0 && (
        <div
          className={cn(
            'rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs',
            isReconciled && negativeCustodians.length === 0
              ? 'border-bank-waste-border bg-bank-waste-soft/60 text-bank-waste-ink'
              : 'border-bank-savings-border bg-bank-savings-soft/70 text-bank-savings-ink',
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            {isReconciled && negativeCustodians.length === 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0 text-bank-waste" />
                <span>
                  ยอดเงินสดในความดูแลรวม ({formatBaht(totals.netCustody)}) ตรงกับยอดฝากสุทธิทั้งโรงเรียน (ครบทุกรายการ ไม่ตัดที่ 1,000 แถว)
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0 text-bank-savings" />
                <span>
                  {negativeCustodians.length > 0
                    ? `พบยอดเดิมติดลบข้ามครู ${negativeCustodians.length} ท่าน (ข้อมูลก่อนกติกาแยกผู้รับฝาก) — ยอดสุทธิรวม ${formatBaht(totals.netCustody)}`
                    : `ยอดสุทธิ ${formatBaht(totals.netCustody)} ต่างจากยอดฝาก−ถอน กรุณากดรีเฟรช`}
                </span>
              </>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-8 text-xs gap-1.5 bg-card"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isFetching && 'animate-spin')} />
            อัปเดต
          </Button>
        </div>
      )}

      <Card className="border-border bg-card">
        <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base font-bold text-foreground">
            สรุปเงินสดในความดูแลรายครู / ผู้รับฝาก
          </CardTitle>
          <Badge variant="outline" className="text-xs font-semibold tabular-nums">
            {rows.length} ท่าน
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="text-center py-12 text-muted-foreground text-sm">กำลังโหลดข้อมูล...</p>
          ) : isError ? (
            <div role="alert" className="p-6 text-center space-y-2">
              <p className="text-sm text-destructive font-medium">โหลดข้อมูลไม่สำเร็จ</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                ลองใหม่
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-center py-12 text-muted-foreground text-sm">
              ยังไม่มีรายการที่บันทึกโดยครู
            </p>
          ) : (
            <>
              {/* Mobile Cards (360x800 friendly) */}
              <div className="divide-y divide-border md:hidden">
                {rows.map((r, idx) => {
                  const totalTxn = r.deposit_count + r.withdraw_count;
                  const isNegative = r.net_custody_balance < 0;
                  return (
                    <article key={r.custodian_key} className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xs font-bold text-muted-foreground w-5 tabular-nums">
                            {idx + 1}
                          </span>
                          <PersonAvatar
                            name={r.recorder_name}
                            photoUrl={r.photo_url}
                            size="sm"
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-foreground truncate">
                              {r.recorder_name}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              รวม {totalTxn.toLocaleString('th-TH')} รายการ
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] font-semibold text-muted-foreground">
                            เงินสดในความดูแล
                          </p>
                          <p
                            className={cn(
                              'text-base font-extrabold tabular-nums',
                              isNegative ? 'text-destructive' : 'text-bank-savings-ink',
                            )}
                          >
                            {formatBaht(r.net_custody_balance)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                        <div className="rounded-lg bg-muted/40 border border-border px-2.5 py-2">
                          <span className="text-muted-foreground block text-[11px]">
                            รับฝาก ({r.deposit_count.toLocaleString('th-TH')} ครั้ง)
                          </span>
                          <span className="font-bold text-primary">
                            +{formatBaht(r.total_deposits)}
                          </span>
                        </div>
                        <div className="rounded-lg bg-muted/40 border border-border px-2.5 py-2">
                          <span className="text-muted-foreground block text-[11px]">
                            จ่ายถอน ({r.withdraw_count.toLocaleString('th-TH')} ครั้ง)
                          </span>
                          <span className="font-bold text-destructive">
                            −{formatBaht(r.total_withdrawals)}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10 text-center">#</TableHead>
                      <TableHead>ครู / ผู้บันทึก</TableHead>
                      <TableHead className="text-right">ครั้งฝาก</TableHead>
                      <TableHead className="text-right">ยอดรับฝากรวม</TableHead>
                      <TableHead className="text-right">ครั้งถอน</TableHead>
                      <TableHead className="text-right">ยอดจ่ายถอนรวม</TableHead>
                      <TableHead className="text-right">เงินสดในความดูแลสุทธิ</TableHead>
                      <TableHead className="text-right">ธุรกรรมรวม</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r, idx) => {
                      const totalTxn = r.deposit_count + r.withdraw_count;
                      const isNegative = r.net_custody_balance < 0;
                      return (
                        <TableRow key={r.custodian_key}>
                          <TableCell className="text-center text-muted-foreground text-xs tabular-nums">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <PersonAvatar
                                name={r.recorder_name}
                                photoUrl={r.photo_url}
                                size="sm"
                              />
                              <span className="font-semibold text-sm text-foreground">
                                {r.recorder_name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums">
                            {r.deposit_count.toLocaleString('th-TH')}
                          </TableCell>
                          <TableCell className="text-right text-sm text-primary font-semibold tabular-nums">
                            {formatBaht(r.total_deposits)}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums">
                            {r.withdraw_count.toLocaleString('th-TH')}
                          </TableCell>
                          <TableCell className="text-right text-sm text-destructive font-semibold tabular-nums">
                            {formatBaht(r.total_withdrawals)}
                          </TableCell>
                          <TableCell
                            className={cn(
                              'text-right text-sm font-extrabold tabular-nums',
                              isNegative ? 'text-destructive' : 'text-bank-savings-ink',
                            )}
                          >
                            {formatBaht(r.net_custody_balance)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant="secondary" className="font-semibold tabular-nums">
                              {totalTxn.toLocaleString('th-TH')} ครั้ง
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
