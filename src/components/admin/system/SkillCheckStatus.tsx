import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { checksUrl, getSkillChecks } from '@/services/skillChecks.service';

const fixes: Record<string, string> = {
    hash: 'ตรวจ commit, ไฟล์ที่ยกเว้น และ SHA-256 ก่อนแก้ทะเบียน อย่าเปลี่ยนแฮชโดยไม่ตรวจต้นทาง',
    metadata: 'ตรวจส่วนหัว SKILL.md ให้มี name และ description ระหว่างบรรทัด ---',
    registry: 'ตรวจชื่อ หมวด คำอธิบาย และเส้นทางในทะเบียน เทียบกับไฟล์ที่ Git ติดตามและกลุ่ม overlaps',
    forge: 'ตรวจ Agent Sprite Forge ให้ครบ 5 ตัว ใช้ repo เดียวกัน ระบุ path ให้ตรงชื่อและล็อก commit เดียวกัน',
    duplicate: 'เทียบเนื้อหากับสกิลเดิมใน log แล้วแก้รายการที่ลงทะเบียนซ้ำ',
    missing: 'ตรวจว่าไฟล์สกิลและ SKILL.md อยู่ใน Git ที่รุ่นและเส้นทางที่ระบุ',
    fetch: 'ตรวจการเข้าถึง GitHub, repo, commit และ path หากเครือข่ายขัดข้องให้รันใหม่',
    install: 'ตรวจสิทธิ์เขียนและชื่อไฟล์ใน log แล้วทดสอบซิงก์ในโฟลเดอร์ใหม่',
};

function label(state: string) {
    switch (state) {
        case 'success': return 'ผ่าน';
        case 'failure': return 'ไม่ผ่าน';
        case 'in_progress': return 'กำลังตรวจ';
        case 'queued': case 'waiting': case 'pending': case 'requested': return 'รอเริ่ม';
        case 'cancelled': return 'ยกเลิกแล้ว';
        case 'timed_out': return 'เกินเวลา';
        case 'skipped': return 'ข้ามการตรวจ';
        default: return 'ยังยืนยันผลไม่ได้';
    }
}

function fallback(step?: string) {
    if (/checkout|fetch skill sources/i.test(step ?? '')) return 'ดึงโค้ดไม่สำเร็จ ตรวจสิทธิ์และขั้นตอน checkout ก่อนรันใหม่';
    if (/setup-node/i.test(step ?? '')) return 'ตรวจการติดตั้ง Node.js ใน workflow แล้วรันใหม่';
    return 'ยังระบุสกิลไม่ได้ เปิด log ของขั้นที่ล้มเหลว แล้วรัน node --test scripts/skills.test.mjs scripts/skills-clean.test.mjs เพื่อตรวจซ้ำ';
}

export function SkillCheckStatus() {
    const { data, error, isFetching, refetch } = useQuery({
        queryKey: ['verify-skills', 'main'],
        queryFn: ({ signal }) => getSkillChecks(signal),
        staleTime: 60_000,
        retry: false,
        refetchInterval: query => ['queued', 'waiting', 'pending', 'requested', 'in_progress'].includes(query.state.data?.state ?? '') ? 60_000 : false,
    });
    return (
        <section aria-label="ผลทดสอบซิงก์" className="space-y-2 rounded-lg border border-border p-3 text-sm [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">ผลทดสอบซิงก์ล่าสุด · GitHub Actions · main</h3>
                <Button variant="outline" className="h-11 gap-2" disabled={isFetching} onClick={() => refetch()}>
                    <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} aria-hidden />
                    {isFetching ? 'กำลังโหลด' : 'รีเฟรชผล'}
                </Button>
            </div>
            <div role="status">
                {error ? <p>{error.message.includes('GitHub') ? error.message : 'ติดต่อ GitHub ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'}</p>
                    : data === null ? 'ยังไม่มีผลตรวจสำหรับ main' : !data ? 'กำลังอ่านผลจาก GitHub…' : (
                        <p>
                            <strong className={cn('mr-2', data.state === 'failure' && 'text-destructive')}>{label(data.state)}</strong>
                            <span className="text-muted-foreground">{data.sha} · อัปเดต {format(new Date(data.updated), 'd MMM yyyy HH:mm', { locale: th })} ตามเวลาเครื่อง</span>
                        </p>
                    )}
            </div>
            {!error && data && <>
                <div className="grid gap-2 md:grid-cols-2">
                    {data.jobs.map(job => (
                        <div key={job.url} className="min-w-0 space-y-1 rounded-md bg-secondary p-3 text-secondary-foreground">
                            <a className="font-medium underline underline-offset-2" href={job.url} target="_blank" rel="noreferrer">
                                {job.name} · {label(job.state)}
                            </a>
                            {job.issues.map(({ id, code }) => (
                                <p key={id + ':' + code}><strong>{id}</strong> · {fixes[code] ?? fixes.install}</p>
                            ))}
                            {job.incomplete && <p>อ่านรายละเอียดข้อผิดพลาดไม่ได้</p>}
                            {job.state === 'failure' && !job.issues.length && <p>{fallback(job.step)}</p>}
                            {['cancelled', 'timed_out'].includes(job.state) && <p>เปิด GitHub Actions แล้วรันใหม่เพื่อยืนยันผล</p>}
                        </div>
                    ))}
                </div>
                {!data.jobs.length && <p>ยังไม่มีรายละเอียดแยกตามระบบ เปิดผลบน GitHub หรือลองรีเฟรชอีกครั้ง</p>}
            </>}
            <a className="inline-block text-primary underline underline-offset-2" href={data?.url ?? checksUrl} target="_blank" rel="noreferrer">
                ดูผลบน GitHub Actions
            </a>
        </section>
    );
}
