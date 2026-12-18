import { useState } from 'react';
import { RolePortalLayout } from '@/components/portal/RolePortalLayout';
import { ScoresManagement } from '@/components/admin/scores/ScoresManagement';
import { ClassroomBoardQuizPanel } from '@/components/admin/scores/ClassroomBoardQuizPanel';
import { PaporGenerator } from '@/components/admin/papor/PaporGenerator';
import { TEACHER_MENU } from './TeacherDashboard';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PenLine, FileText, Trophy } from 'lucide-react';

export default function TeacherScores() {
    const [tab, setTab] = useState<'papor' | 'daily' | 'board-quiz'>('papor');

    return (
        <RolePortalLayout title="Portal ครู" subtitle="ครู/บุคลากร" menu={TEACHER_MENU} accent="teacher">
            <div className="space-y-4 print:space-y-0 print:p-0 print:m-0">
                <Tabs value={tab} onValueChange={(v) => setTab(v as 'papor' | 'daily' | 'board-quiz')}>
                    <TabsList className="grid w-full grid-cols-3 max-w-2xl print:hidden">
                        <TabsTrigger value="papor" className="gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            ระบบ ปพ.5 / ปพ.6 สพฐ.
                        </TabsTrigger>
                        <TabsTrigger value="daily" className="gap-2">
                            <PenLine className="w-4 h-4" />
                            ระบบคะแนนเก็บย่อย
                        </TabsTrigger>
                        <TabsTrigger value="board-quiz" className="gap-2">
                            <Trophy className="w-4 h-4 text-amber-600" />
                            คะแนนเก็บตอบหน้าชั้น
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="papor" className="pt-2 print:pt-0 print:m-0">
                        <PaporGenerator />
                    </TabsContent>
                    <TabsContent value="daily" className="pt-2 print:pt-0 print:m-0">
                        <ScoresManagement />
                    </TabsContent>
                    <TabsContent value="board-quiz" className="pt-2 print:pt-0 print:m-0">
                        <ClassroomBoardQuizPanel />
                    </TabsContent>
                </Tabs>
            </div>
        </RolePortalLayout>
    );
}
