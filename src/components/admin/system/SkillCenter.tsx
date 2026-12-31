import { useState } from 'react';
import { SkillCheckStatus } from './SkillCheckStatus';
import { ChevronDown, GitCompareArrows, Library } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import registry from '../../../../tooling/skills-registry.json';
import type { indexUsage } from './skillUsage';

type Skill = { category: string; kind: string; use: string; example?: string; repo?: string; rev?: string; path?: string };
const skills: Record<string, Skill> = registry.skills;
const ids = Object.keys(skills);
const categories = [...new Set(ids.map(id => skills[id].category))];
const kinds: Record<string, string> = {
    project: 'โรงเรียน', template: 'แม่แบบ', github: 'GitHub', guide: 'คู่มือ', personal: 'ส่วนตัว', manual: 'ติดตั้งเอง',
};
const groups = registry.overlaps;
const pageSize = 6;

export function SkillCenter({ usage }: { usage: ReturnType<typeof indexUsage> }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('');
    const [compare, setCompare] = useState(false);
    const [page, setPage] = useState(0);
    const [order, setOrder] = useState('');
    const frequency = (id: string) => usage.bySkill.get(id)?.length ?? 0;
    const unlisted = [...usage.bySkill.keys()].filter(id => !Object.hasOwn(skills, id));
    const matches = (id: string) => {
        const { category: name, use, example, kind, repo } = skills[id];
        return (!category || category === name) &&
            [id, name, use, example, kinds[kind], repo].join(' ').toLowerCase().includes(query.trim().toLowerCase());
    };
    const results = ids.filter(matches).filter(id => {
        if (order === 'missing') return !frequency(id);
        if (order === 'least' || order === 'most') return frequency(id) > 0;
        return true;
    });
    if (order) results.sort((a, b) => (frequency(a) - frequency(b)) * (order === 'least' ? 1 : -1));
    const related = groups.filter(group => group.some(matches));
    const count = compare ? related.length : results.length;
    const limit = compare ? 1 : pageSize;
    const pages = Math.ceil(count / limit);
    const visible = compare ? related[page] ?? [] : results.slice(page * limit, (page + 1) * limit);

    return (
        <details className="group/center min-w-0 rounded-xl border border-border bg-card text-foreground" onToggle={event => setOpen(event.currentTarget.open)}>
            <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-4 focus-visible:ring-2 focus-visible:ring-ring">
                <Library className="size-5 shrink-0 text-primary" />
                <span className="flex-1">
                    <span className="block text-lg font-semibold">ศูนย์จัดการสกิล</span>
                    <span className="text-sm text-muted-foreground">{ids.length} รายการ · {categories.length} หมวด · {groups.length} กลุ่มงานคล้ายกัน</span>
                </span>
                <ChevronDown className="size-5 shrink-0 group-open/center:rotate-180" />
            </summary>
            <div className="space-y-3 border-t border-border p-4">
                {open && <SkillCheckStatus />}
                <p className="text-sm text-muted-foreground">ข้อมูลจากทะเบียนกลาง ณ รุ่นที่เผยแพร่ ตรวจสกิลในเครื่องด้วย <code>pnpm run doctor</code></p>
                <div className="rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
                    <strong>มีข้อมูลสกิล {usage.recorded} จาก {usage.releases.length} รุ่น</strong>
                    <p>นับสกิลละหนึ่งครั้งต่อรุ่น เฉพาะที่มีหลักฐาน รุ่นที่ไม่มีบันทึกยังสรุปไม่ได้ว่าไม่ได้ใช้</p>
                    {unlisted.length > 0 && <details className="mt-2">
                        <summary className="cursor-pointer">สกิลนอกทะเบียนที่พบในประวัติ ({unlisted.length})</summary>
                        {unlisted.map(id => <p key={id} className="[overflow-wrap:anywhere]">
                            {id} · {frequency(id)} รุ่น{' '}
                            {usage.bySkill.get(id)?.map(r => <a key={r.index} className="mr-2 underline" href={`#release-${r.index}`}>{r.version}</a>)}
                        </p>)}
                    </details>}
                </div>
                {!compare && <label className="flex flex-wrap items-center gap-2 text-sm">
                    ประวัติการใช้
                    <select className="h-11 max-w-full rounded-md border border-border bg-background px-3" value={order}
                        onChange={e => { setOrder(e.target.value); setPage(0); }}>
                        <option value="">ทั้งหมดตามทะเบียน</option>
                        <option value="most">ใช้มากไปน้อย</option>
                        <option value="least">ใช้น้อยไปมาก</option>
                        <option value="missing">ยังไม่มีบันทึก ({ids.filter(id => !frequency(id)).length})</option>
                    </select>
                </label>}
                <div className="grid gap-2 lg:grid-cols-[1fr_auto_auto]">
                    <Input type="search" aria-label="ค้นหาสกิล" placeholder="ค้นหาชื่อ งาน หรือตัวอย่าง" value={query}
                        className="h-11 min-w-0" onChange={e => { setQuery(e.target.value); setPage(0); }} />
                    <select aria-label="หมวดสกิล" className="h-11 rounded-md border border-border bg-background px-3 text-sm"
                        value={category} onChange={e => { setCategory(e.target.value); setPage(0); }}>
                        <option value="">ทุกหมวด</option>
                        {categories.map(name => <option key={name}>{name}</option>)}
                    </select>
                    <Button variant={compare ? 'default' : 'outline'} aria-pressed={compare} className="h-11 gap-2"
                        onClick={() => { setCompare(!compare); setPage(0); }}>
                        <GitCompareArrows className="size-4" />เปรียบเทียบงานคล้ายกัน
                    </Button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span role="status">{count ? (compare ? 'กลุ่ม' : 'หน้า') + ' ' + (page + 1) + ' / ' + pages + ' · ' + count + (compare ? ' กลุ่ม' : ' รายการ') : 'ไม่พบผลลัพธ์'}</span>
                    {pages > 1 && <div className="flex gap-2">
                        <Button variant="outline" className="h-11" disabled={!page} onClick={() => setPage(page - 1)}>ก่อนหน้า</Button>
                        <Button variant="outline" className="h-11" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>ถัดไป</Button>
                    </div>}
                    {!count && <Button variant="outline" className="h-11" onClick={() => { setCategory(''); setQuery(''); setOrder(''); setPage(0); }}>ล้างตัวกรอง</Button>}
                </div>
                {compare && count > 0 && <p className="text-sm">แสดงทั้งกลุ่มที่ตรงกับตัวกรอง รวมถึงสกิลที่อยู่ต่างหมวด</p>}
                <div className={cn('grid gap-3 md:grid-cols-2', !compare && 'xl:grid-cols-3')}>
                    {visible.map((id, index) => {
                        const skill = skills[id];
                        return (
                            <article key={id} className="flex min-w-0 flex-col gap-2 rounded-lg border border-border p-3 text-sm [overflow-wrap:anywhere]">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                    {skill.category} · {kinds[skill.kind] ?? skill.kind}
                                    {compare && !index && <span className="rounded bg-secondary px-2 py-1 text-secondary-foreground">แนะนำให้เริ่มที่นี่</span>}
                                </div>
                                <h3 className="text-base font-semibold">{id}</h3>
                                {frequency(id) ? <details>
                                    <summary className="cursor-pointer font-medium text-primary">ใช้ใน {frequency(id)} รุ่น · ดูฟีเจอร์</summary>
                                    <ul className="mt-1 max-h-48 space-y-2 overflow-y-auto">
                                        {usage.bySkill.get(id)?.map(r => <li key={r.index}>
                                            <a href={`#release-${r.index}`} className="underline underline-offset-2">
                                                {r.version} {r.title}
                                            </a>
                                            <p className="text-xs text-muted-foreground">{r.date} · {r.source}</p>
                                        </li>)}
                                    </ul>
                                </details> : <p className="text-muted-foreground">ยังไม่มีบันทึกการใช้</p>}
                                <p>{skill.use}</p>
                                {skill.example && <p className="text-muted-foreground">ตัวอย่าง · {skill.example}</p>}
                                {skill.repo && <a className="mt-auto text-primary underline underline-offset-4"
                                    href={`https://github.com/${skill.repo}/tree/${skill.rev}/${skill.path ?? ''}`} target="_blank" rel="noreferrer">
                                    {skill.repo} · {skill.rev?.slice(0, 7)}
                                </a>}
                                {!compare && groups.some(group => group.includes(id)) &&
                                    <Button variant="outline" className="mt-auto h-11" onClick={() => {
                                        setPage(related.findIndex(group => group.includes(id)));
                                        setCompare(true);
                                    }}>เทียบกับสกิลใกล้เคียง</Button>}
                            </article>
                        );
                    })}
                </div>
            </div>
        </details>
    );
}
