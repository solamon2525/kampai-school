import { ReactNode, useState, useMemo } from 'react';
import SchoolLogoMark from '@/components/SchoolLogoMark';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu, LogOut, Home, UserCheck, SlidersHorizontal, Search } from 'lucide-react';
import { useSchoolSettings } from '@/hooks/useSchoolSettings';
import { ADMIN_QUICK_MENU_CATALOG } from '@/lib/quickMenuCatalog';
import { ScanFAB } from '@/components/shared/ScanFAB';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { useCommandPalette } from '@/hooks/useCommandPalette';
import { TeacherOnboardingTour } from '@/components/portal/TeacherOnboardingTour';

export interface PortalMenuItem {
    id: string;
    label: string;
    icon: React.ElementType;
    path: string;
}

interface RolePortalLayoutProps {
    children: ReactNode;
    title: string;
    subtitle: string;
    menu: PortalMenuItem[];
    accent: 'teacher' | 'parent';
}

const ACCENT = {
    teacher: 'from-slate-700 to-slate-600',
    parent: 'from-rose-600 to-rose-500',
};

export const RolePortalLayout = ({ children, title, subtitle, menu, accent }: RolePortalLayoutProps) => {
    const { userEmail, role, allowedMenus = [] } = useAuth();
    const { settings } = useSchoolSettings();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const { setOpen: openPalette } = useCommandPalette();
    const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/admin');
    };

    const filteredBaseMenu = useMemo(() => {
        if (role !== 'admin') {
            return menu.filter((item) => item.id !== 'exam');
        }
        return menu;
    }, [menu, role]);

    const dynamicMenu = useMemo(() => {
        if (role === 'teacher' && allowedMenus && allowedMenus.length > 0) {
            const permittedAdminItems = ADMIN_QUICK_MENU_CATALOG.filter((item) =>
                allowedMenus.includes(item.id)
            ).map((item) => ({
                id: item.id,
                label: item.label,
                icon: item.icon,
                path: item.path,
            }));
            
            // ป้องกันเมนูซ้ำซ้อน
            const menuIds = new Set(filteredBaseMenu.map(m => m.id));
            const uniquePermitted = permittedAdminItems.filter(item => !menuIds.has(item.id));
            
            return [...filteredBaseMenu, ...uniquePermitted];
        }
        return filteredBaseMenu;
    }, [filteredBaseMenu, role, allowedMenus]);

    const Sidebar = () => (
        <div className="flex flex-col h-full">
            <div className={`p-4 bg-gradient-to-r ${ACCENT[accent]} text-white`}>
                <Link to="/" className="flex items-center gap-3">
                    <SchoolLogoMark className="w-10 h-10 bg-white/20" fallbackClassName="text-white" />
                    <div>
                        <h1 className="font-bold text-sm">{settings.school_name}</h1>
                        <p className="text-xs opacity-80">{title}</p>
                    </div>
                </Link>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {dynamicMenu.map((item) => {
                    const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                    return (
                        <button
                            key={item.id}
                            onClick={() => { navigate(item.path); setMobileOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-left ${
                                isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'
                            }`}
                        >
                            <item.icon className="w-4 h-4" />
                            <span className="text-sm">{item.label}</span>
                        </button>
                    );
                })}
            </nav>
            <div className="p-3 border-t">
                <div className="flex items-center gap-3 mb-3 px-1">
                    <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
                        <UserCheck className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="font-medium text-xs truncate">{userEmail}</p>
                        <p className="text-[10px] text-muted-foreground">{subtitle}</p>
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <div className="flex justify-end">
                        <LanguageSwitcher className="h-8 px-2" />
                    </div>
                    {(role === 'admin' || allowedMenus.length > 0) && (
                        <Button
                            variant="default"
                            size="sm"
                            className="w-full h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => { navigate('/admin/dashboard'); setMobileOpen(false); }}
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5 mr-1" />
                            ระบบบริหารหลังบ้าน
                        </Button>
                    )}
                    <div className="flex gap-1.5">
                        <Button variant="outline" size="sm" className="flex-1 h-8 text-xs" onClick={() => navigate('/')}>
                            <Home className="w-3.5 h-3.5 mr-1" /> หน้าเว็บ
                        </Button>
                        <Button variant="outline" size="sm" className="h-8 px-2.5" onClick={handleLogout}>
                            <LogOut className="w-3.5 h-3.5" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-secondary print:bg-white print:min-h-0">
            <aside className="fixed left-0 top-0 h-full w-64 bg-card border-r shadow-lg z-40 hidden lg:block print:hidden">
                <Sidebar />
            </aside>
            <div className="lg:hidden sticky top-0 z-40 flex items-center gap-2 px-4 py-3 bg-card border-b print:hidden">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="เปิดเมนู"><Menu className="w-5 h-5" /></Button></SheetTrigger>
                    <SheetContent side="left" className="p-0 w-72"><Sidebar /></SheetContent>
                </Sheet>
                <h1 className="font-bold text-primary text-sm truncate flex-1">{title}</h1>
                <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => openPalette(true)}
                    aria-label="ค้นหา (Ctrl+K)"
                >
                    <Search className="w-4 h-4" />
                </Button>
                <LanguageSwitcher className="h-8 px-2 shrink-0" />
            </div>
            <div className="hidden lg:flex lg:ml-64 sticky top-0 z-30 justify-end items-center gap-2 px-6 py-2 bg-card/95 backdrop-blur border-b border-border print:hidden">
                <button
                    type="button"
                    onClick={() => openPalette(true)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-secondary/40 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors min-w-[220px]"
                    aria-label="ค้นหา (Ctrl+K)"
                >
                    <Search className="w-3.5 h-3.5" />
                    <span className="flex-1 text-left">ค้นหานักเรียน, ข่าว, คำสั่ง...</span>
                    <kbd className="px-1.5 py-0.5 rounded bg-border/50 text-[10px] font-mono">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
                </button>
                <LanguageSwitcher />
            </div>
            <main className="lg:ml-64 min-h-screen print:ml-0 print:p-0 print:m-0 print:min-h-0 print:w-full">{children}</main>
            {/* Floating Action Button — สแกน QR ด่วน (mobile only) */}
            <div className="print:hidden">
                <ScanFAB />
                {accent === 'teacher' && <TeacherOnboardingTour enabled />}
            </div>
        </div>
    );
};
