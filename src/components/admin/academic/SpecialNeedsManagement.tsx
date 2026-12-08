import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { specialNeedsService } from '@/services/academic.service';
import { studentsService } from '@/services/students.service';
import { ThaiDatePicker } from '@/components/shared/ThaiDatePicker';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { ConfirmDialog } from '@/components/admin/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Search, RefreshCw } from 'lucide-react';

interface StudentSummaryRef {
  student_code: string | null;
  name: string;
  first_name: string | null;
  last_name: string | null;
  class: string;
  room: string | null;
  photo_url: string | null;
}

interface SpecialNeed {
  id: string;
  student_id: string;
  need_type: string;
  description: string | null;
  support_plan: string | null;
  support_by: string | null;
  status: string;
  start_date: string;
  end_date: string | null;
  notes: string | null;
  students?: StudentSummaryRef | null;
}

interface StudentOption {
  id: string;
  student_code: string | null;
  name: string;
  first_name: string | null;
  last_name: string | null;
  class: string;
  room: string | null;
  photo_url: string | null;
}

const getStudentDisplayName = (s?: { name?: string | null; first_name?: string | null; last_name?: string | null } | null) =>
  s ? (s.first_name || s.last_name ? `${s.first_name ?? ''} ${s.last_name ?? ''}`.trim() : s.name || '-') : '-';

const getStudentClassLabel = (s?: { class?: string | null; room?: string | null } | null) =>
  s?.class ? `${s.class}${s.room ? `/${s.room}` : ''}` : '';

const NEED_TYPES = ['บกพร่องทางการเรียน','พิการ','ด้อยโอกาส','ปัญญาเจริญ','สุขภาพจิต','อื่นๆ'];
const STATUS_COLOR: Record<string, string> = {
  'ติดตาม': 'bg-yellow-100 text-yellow-800',
  'กำลังช่วยเหลือ': 'bg-blue-100 text-blue-800',
  'จบแล้ว': 'bg-green-100 text-green-800',
};
const NEED_COLOR: Record<string, string> = {
  'บกพร่องทางการเรียน': 'bg-orange-100 text-orange-800',
  'พิการ': 'bg-red-100 text-red-800',
  'ด้อยโอกาส': 'bg-muted text-muted-foreground',
  'ปัญญาเจริญ': 'bg-emerald-100 text-emerald-800',
  'สุขภาพจิต': 'bg-amber-100 text-amber-800',
  'อื่นๆ': 'bg-muted text-muted-foreground',
};

const emptyForm = {
  student_id: '', need_type: 'บกพร่องทางการเรียน', description: '',
  support_plan: '', support_by: '', status: 'ติดตาม',
  start_date: new Date().toISOString().slice(0, 10), end_date: '', notes: '',
};

export const SpecialNeedsManagement = () => {
  const [search, setSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('ทั้งหมด');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SpecialNeed | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    data: records = [],
    isLoading: loading,
    isError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['special-needs-records'],
    queryFn: async () => {
      const { data, error } = await specialNeedsService.getAll();
      if (error) throw error;
      return (data as SpecialNeed[]) || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ['academic-student-options'],
    queryFn: async () => {
      const { data, error } = await studentsService.getAcademicOptions();
      if (error) throw error;
      return (data as StudentOption[]) || [];
    },
  });

  const filteredStudents = studentSearch
    ? students.filter(
        (s) =>
          getStudentDisplayName(s).includes(studentSearch) ||
          (s.student_code ?? '').includes(studentSearch),
      )
    : students;

  const filtered = records.filter(r => {
    if (filterStatus !== 'ทั้งหมด' && r.status !== filterStatus) return false;
    if (search) {
      const name = getStudentDisplayName(r.students);
      if (!name.includes(search)) return false;
    }
    return true;
  });

  const openAdd = () => { setEditing(null); setForm({ ...emptyForm }); setStudentSearch(''); setDialogOpen(true); };
  const openEdit = (r: SpecialNeed) => {
    setEditing(r);
    setForm({
      student_id: r.student_id, need_type: r.need_type, description: r.description || '',
      support_plan: r.support_plan || '', support_by: r.support_by || '', status: r.status,
      start_date: r.start_date, end_date: r.end_date || '', notes: r.notes || '',
    });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const { error } = editing
        ? await specialNeedsService.update(editing.id, payload)
        : await specialNeedsService.insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: editing ? 'แก้ไขสำเร็จ' : 'เพิ่มสำเร็จ' });
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['special-needs-records'] });
    },
    onError: (err: Error) => {
      toast({ title: 'เกิดข้อผิดพลาด', description: err.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await specialNeedsService.delete(id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'ลบสำเร็จ' });
      setDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ['special-needs-records'] });
    },
    onError: (err: Error) => {
      toast({ title: 'ลบไม่สำเร็จ', description: err.message, variant: 'destructive' });
    },
  });

  const handleSubmit = () => {
    if (!form.student_id || !form.need_type) { toast({ title: 'กรุณาเลือกนักเรียนและประเภท', variant: 'destructive' }); return; }
    saveMutation.mutate({
      student_id: form.student_id, need_type: form.need_type,
      description: form.description || null, support_plan: form.support_plan || null,
      support_by: form.support_by || null, status: form.status,
      start_date: form.start_date, end_date: form.end_date || null, notes: form.notes || null,
    });
  };

  const selectedStudent = students.find(s => s.id === form.student_id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-end">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-muted-foreground" />
          <Input placeholder="ค้นหาชื่อนักเรียน..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
        </div>
        <div>
          <Label className="text-xs">สถานะ</Label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-36 h-8 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{['ทั้งหมด','ติดตาม','กำลังช่วยเหลือ','จบแล้ว'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button onClick={openAdd} size="sm" className="ml-auto"><Plus className="w-4 h-4 mr-1" />เพิ่มข้อมูล</Button>
      </div>

      {loading ? <p className="text-center text-muted-foreground py-8">กำลังโหลด...</p> : isError ? (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center space-y-2">
          <p className="text-sm text-destructive">โหลดข้อมูลไม่สำเร็จ: {(queryError as Error)?.message}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> ลองใหม่
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.length === 0 && <p className="text-center text-muted-foreground py-8">ไม่พบข้อมูล</p>}
          {filtered.map(r => (
            <div key={r.id} className="flex items-start gap-3 p-3 border border-border rounded-lg hover:bg-muted/40">
              <PersonAvatar name={getStudentDisplayName(r.students)} photoUrl={r.students?.photo_url} size="sm" className="mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm">
                    {getStudentDisplayName(r.students)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {getStudentClassLabel(r.students)}
                  </span>
                  <Badge className={`text-xs ${NEED_COLOR[r.need_type] || ''}`}>{r.need_type}</Badge>
                  <Badge className={`text-xs ${STATUS_COLOR[r.status]}`}>{r.status}</Badge>
                </div>
                {r.description && <p className="text-xs text-muted-foreground mt-1 truncate">{r.description}</p>}
                {r.support_by && <p className="text-xs text-muted-foreground">ผู้ดูแล: {r.support_by}</p>}
                <p className="text-xs text-muted-foreground">เริ่ม: {r.start_date}</p>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(r.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'แก้ไขข้อมูล' : 'เพิ่มนักเรียนที่ต้องการความช่วยเหลือ'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs">ค้นหานักเรียน</Label>
              <Input placeholder="พิมพ์ชื่อ/รหัส..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} className="h-8 text-sm mb-1" />
              {selectedStudent && (
                <div className="text-xs bg-primary/10 border border-primary/20 rounded p-2 mb-1 flex items-center gap-2">
                  <PersonAvatar name={getStudentDisplayName(selectedStudent)} photoUrl={selectedStudent.photo_url} size="xs" />
                  <span>เลือก: {getStudentDisplayName(selectedStudent)} ({getStudentClassLabel(selectedStudent)})</span>
                </div>
              )}
              {studentSearch && (
                <div className="max-h-32 overflow-y-auto border border-border rounded text-xs">
                  {filteredStudents.slice(0, 10).map(s => (
                    <button key={s.id} onClick={() => { setForm(f => ({ ...f, student_id: s.id })); setStudentSearch(''); }}
                      className="w-full text-left px-2 py-1 hover:bg-muted border-b border-border last:border-0 flex items-center gap-2">
                      <PersonAvatar name={getStudentDisplayName(s)} photoUrl={s.photo_url} size="xs" />
                      <span>{getStudentDisplayName(s)} — {getStudentClassLabel(s)} ({s.student_code})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">ประเภทความต้องการ *</Label>
                <Select value={form.need_type} onValueChange={v => setForm(f => ({ ...f, need_type: v }))}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{NEED_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">สถานะ</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{['ติดตาม','กำลังช่วยเหลือ','จบแล้ว'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">วันที่เริ่ม</Label>
                <ThaiDatePicker value={form.start_date} onChange={v => setForm(f => ({ ...f, start_date: v }))} className="h-8" />
              </div>
              <div>
                <Label className="text-xs">วันที่สิ้นสุด</Label>
                <ThaiDatePicker value={form.end_date} onChange={v => setForm(f => ({ ...f, end_date: v }))} className="h-8" />
              </div>
              <div>
                <Label className="text-xs">ผู้ดูแล/ผู้รับผิดชอบ</Label>
                <Input value={form.support_by} onChange={e => setForm(f => ({ ...f, support_by: e.target.value }))} className="h-8 text-sm" />
              </div>
            </div>
            <div>
              <Label className="text-xs">รายละเอียดความต้องการ</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} className="text-sm" />
            </div>
            <div>
              <Label className="text-xs">แผนการช่วยเหลือ</Label>
              <Textarea value={form.support_plan} onChange={e => setForm(f => ({ ...f, support_plan: e.target.value }))} rows={2} className="text-sm" />
            </div>
            <div>
              <Label className="text-xs">หมายเหตุ</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={1} className="text-sm" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSubmit} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); }}
        title="ยืนยันการลบข้อมูล"
        description="ต้องการลบข้อมูลนักเรียนที่ต้องการความช่วยเหลือรายการนี้ใช่หรือไม่?"
        confirmText="ลบข้อมูล"
      />
    </div>
  );
};
