import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { savingsSummaryService, type PublicSavingsSummary } from '@/services/savings.service';
import { wasteSummaryService } from '@/services/waste-bank.service';
import { useSchoolSettings } from '@/hooks/useSchoolSettings';
import { Facebook, Youtube, Instagram, MessageCircle, Link as LinkIcon, Image, Users, Monitor, FileText, ArrowRight, Recycle, Wallet, Trophy, Sparkles } from 'lucide-react';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { conductService } from '@/services/conduct.service';
import { SaverTierBadge } from '@/components/savings/SaverTierBadge';
import { staggerContainerVariants, fadeInVariants } from '@/hooks/useScrollReveal';
import { cn } from '@/lib/utils';

// ─── WasteBank Widget ─────────────────────────────────────

const MEDALS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

const DUMMY_DOCS_RIGHT = [
  { id: 'dummy-rd1', title: 'คู่มือนักเรียนและผู้ปกครอง',  category: 'ทั่วไป',         file_url: '#' },
  { id: 'dummy-rd2', title: 'ใบสมัครเรียน ปี 2569',         category: 'รับสมัคร',       file_url: '#' },
  { id: 'dummy-rd3', title: 'ปฏิทินวิชาการประจำปี',          category: 'วิชาการ',        file_url: '#' },
  { id: 'dummy-rd4', title: 'แบบฟอร์มใบลากิจ/ลาป่วย',        category: 'เอกสารนักเรียน', file_url: '#' },
  { id: 'dummy-rd5', title: 'ระเบียบการแต่งกายของนักเรียน', category: 'ทั่วไป',         file_url: '#' },
];

const DUMMY_SOCIAL = [
  { platform: 'facebook',  url: '#' },
  { platform: 'youtube',   url: '#' },
  { platform: 'instagram', url: '#' },
  { platform: 'line',      url: '#' },
];

const WasteBankWidget = () => {
  const { data: summaries = [], isLoading } = useQuery({
    queryKey: ['public-waste-top5'],
    queryFn: async () => {
      const { data } = await wasteSummaryService.getTopPublic(5);
      return data ?? [];
    },
    staleTime: 60_000,
  });

  const top5 = useMemo(
    () => [...summaries].sort((a, b) => Number(b.total_points_earned ?? 0) - Number(a.total_points_earned ?? 0)).slice(0, 5),
    [summaries],
  );
  const totalPoints = top5.reduce((acc, s) => acc + Number(s.total_points_earned ?? 0), 0);
  const totalItems  = top5.reduce((acc, s) => acc + Number(s.total_items ?? 0), 0);

  return (
    <div className="bg-card rounded-2xl border border-bank-waste-border shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-bank-waste text-bank-waste-foreground px-4 py-3 flex items-center gap-2">
        <Recycle className="w-5 h-5 shrink-0" />
        <h3 className="font-semibold text-sm">🏆 ธนาคารขยะ — Top 5</h3>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2 px-4 py-3 bg-bank-waste-soft border-b border-bank-waste-border">
        <div className="text-center">
          <p className="text-xs text-muted-foreground">คะแนนรวม (Top 5)</p>
          <p className="font-bold text-bank-waste-ink text-sm tabular-nums">{totalPoints.toLocaleString('th-TH')} คะแนน</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-muted-foreground">จำนวนชิ้น (Top 5)</p>
          <p className="font-bold text-foreground text-sm tabular-nums">{totalItems.toLocaleString('th-TH')} ชิ้น</p>
        </div>
      </div>

      {/* Top 5 list */}
      {isLoading ? (
        <div className="py-6 flex items-center justify-center text-sm text-muted-foreground">กำลังโหลด...</div>
      ) : top5.length === 0 ? (
        <div className="py-6 flex items-center justify-center text-sm text-muted-foreground">ยังไม่มีข้อมูล</div>
      ) : (
        <ul className="divide-y divide-border">
          {top5.map((s, i) => (
            <li key={s.student_id ?? i} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 transition-colors">
              {/* Rank badge */}
              <div className={cn('w-7 h-7 rounded-full border border-bank-waste-border bg-bank-waste-soft text-bank-waste-ink flex items-center justify-center flex-shrink-0 text-xs font-bold')}>
                {MEDALS[i]}
              </div>
              {/* Photo */}
              <PersonAvatar
                name={s.full_name ?? '-'}
                photoUrl={s.photo_url}
                size="sm"
                className="border border-bank-waste-border flex-shrink-0"
              />
              {/* Name & stats */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{s.full_name ?? '-'}</p>
                <p className="text-[11px] text-muted-foreground">{s.class_name ?? ''} · {Number(s.total_transactions ?? 0)} ครั้ง · {Number(s.total_items ?? 0)} ชิ้น</p>
              </div>
              {/* Points */}
              <span className="text-xs font-bold text-bank-waste-ink flex-shrink-0 tabular-nums">{Number(s.total_points_earned ?? 0).toLocaleString('th-TH')} คะแนน</span>
            </li>
          ))}
        </ul>
      )}

      {/* Footer link */}
      <div className="px-4 py-2.5 border-t border-bank-waste-border bg-bank-waste-soft">
        <Link to="/waste-bank" className="text-xs text-bank-waste-ink hover:underline flex items-center justify-between font-semibold">
          <span className="flex items-center gap-1">
            <Recycle className="w-3.5 h-3.5" /> ดูธนาคารขยะทั้งหมด
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

// ─── SavingsBank Widget ───────────────────────────────────
// ⚠️ Privacy: หน้านี้สาธารณะ — ห้ามแสดงตัวเลขเงิน
// จัดอันดับ + แสดงเฉพาะ "จำนวนครั้งฝาก" + tier (รางวัลวินัย ไม่ใช่ความรวย)

const SavingsBankWidget = () => {
  const [rows, setRows] = useState<PublicSavingsSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    savingsSummaryService.getLeaderboard()
      .then(({ data }) => {
        setRows(data ?? []);
        setIsLoading(false);
      });
  }, []);

  const top5 = useMemo(() => rows.slice(0, 5), [rows]);
  const totalSavers = rows.length;
  const totalDeposits = rows.reduce((acc, r) => acc + Number(r.deposit_count ?? 0), 0);

  return (
    <div className="bg-card rounded-2xl border border-bank-savings-border shadow-sm overflow-hidden">
      {/* Header — Savings Warm Gold-Bronze */}
      <div className="bg-bank-savings text-bank-savings-foreground px-4 py-3">
        <div className="text-[10px] font-bold uppercase tracking-[0.15em] opacity-90 mb-0.5">
          Hall of Savers · Top 5
        </div>
        <h3 className="font-extrabold text-sm flex items-center gap-1.5">
          <Wallet className="w-4 h-4 shrink-0" /> ธนาคารพอเพียง
        </h3>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2 px-4 py-3 bg-bank-savings-soft border-b border-bank-savings-border">
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">นักเรียนที่ออม</p>
          <p className="font-extrabold text-foreground text-sm tabular-nums">{totalSavers.toLocaleString('th-TH')} คน</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">ครั้งฝากรวม</p>
          <p className="font-extrabold text-bank-savings-ink text-sm tabular-nums">{totalDeposits.toLocaleString('th-TH')}</p>
        </div>
      </div>

      {/* Top 5 list */}
      {isLoading ? (
        <div className="py-6 flex items-center justify-center text-sm text-muted-foreground font-medium">กำลังโหลด...</div>
      ) : top5.length === 0 ? (
        <div className="py-6 flex items-center justify-center text-sm text-muted-foreground font-medium">ยังไม่มีข้อมูล</div>
      ) : (
        <ul className="divide-y divide-border">
          {top5.map((s, i) => (
            <li key={s.student_id ?? i} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 transition-colors">
              <div className={cn('w-7 h-7 rounded-full border border-bank-savings-border bg-bank-savings-soft text-bank-savings-ink flex items-center justify-center flex-shrink-0 text-xs font-bold')}>
                {MEDALS[i]}
              </div>
              <PersonAvatar
                name={s.full_name ?? '-'}
                photoUrl={s.photo_url}
                size="sm"
                className="border border-bank-savings-border flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-foreground truncate">{s.full_name ?? '-'}</p>
                <div className="flex items-center gap-1">
                  <p className="text-[11px] text-muted-foreground font-medium">{s.class_name ?? ''}</p>
                  <SaverTierBadge depositCount={s.deposit_count} size="sm" showLabel={false} />
                </div>
              </div>
              <span className="text-xs font-extrabold text-bank-savings-ink flex-shrink-0 tabular-nums">
                {Number(s.deposit_count ?? 0).toLocaleString('th-TH')}
                <span className="text-[10px] font-semibold text-muted-foreground ml-0.5">ครั้ง</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Footer link */}
      <div className="px-4 py-2.5 border-t border-bank-savings-border bg-bank-savings-soft">
        <Link to="/savings-bank" className="text-xs text-bank-savings-ink hover:underline flex items-center justify-between font-bold">
          <span>ดูธนาคารพอเพียงทั้งหมด</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

// ─── VirtueBank Widget ────────────────────────────────────

interface VirtueHeroRow {
  student_id: string;
  name: string;
  class: string;
  photo_url: string | null;
  total_xp: number;
  deeds_count: number;
  available_points: number;
}

const VirtueBankWidget = () => {
  const [heroes, setHeroes] = useState<VirtueHeroRow[]>([]);
  const [totalScores, setTotalScores] = useState<number>(0);
  const [totalDeeds, setTotalDeeds] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const loadVirtueData = async () => {
      try {
        const { data, error } = await conductService.getTop10Heroes(5);
        if (!isMounted) return;
        if (!error && data) {
          setHeroes(
            data.map((r) => ({
              student_id: r.student_id,
              name: r.name,
              class: r.class,
              photo_url: r.photo_url ?? null,
              total_xp: Number(r.total_xp),
              deeds_count: Number(r.deeds_count),
              available_points: Number(r.available_points ?? r.total_xp),
            }))
          );
        }

        // สรุปคะแนนสะสมและครั้งความดีรวมของปีการศึกษาปัจจุบัน
        const stats = await conductService.getSummaryStats();
        if (!isMounted) return;
        setTotalScores(stats.totalScores);
        setTotalDeeds(stats.totalDeeds);
      } catch (err) {
        console.error('Error loading virtue widget:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadVirtueData();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="bg-card rounded-2xl border border-bank-virtue-border shadow-sm overflow-hidden">
      {/* Header — Virtue Deep Navy */}
      <div className="bg-bank-virtue text-bank-virtue-foreground px-4 py-3">
        <div className="text-[10px] font-bold uppercase tracking-[0.15em] opacity-90 mb-0.5">
          Hall of Fame · Top 5
        </div>
        <h3 className="font-extrabold text-sm flex items-center gap-1.5">
          <Trophy className="w-4 h-4 shrink-0" /> ธนาคารความดี
        </h3>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2 px-4 py-3 bg-bank-virtue-soft border-b border-bank-virtue-border">
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">คะแนนสะสมรวม</p>
          <p className="font-extrabold text-bank-virtue-ink text-sm tabular-nums">
            {totalScores.toLocaleString('th-TH')} คะแนน
          </p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">บันทึกความดีรวม</p>
          <p className="font-extrabold text-foreground text-sm tabular-nums">
            {totalDeeds.toLocaleString('th-TH')} ครั้ง
          </p>
        </div>
      </div>

      {/* Top 5 list */}
      {isLoading ? (
        <div className="py-6 flex items-center justify-center text-sm text-muted-foreground font-medium">กำลังโหลด...</div>
      ) : heroes.length === 0 ? (
        <div className="py-6 flex items-center justify-center text-sm text-muted-foreground font-medium">ยังไม่มีข้อมูล</div>
      ) : (
        <ul className="divide-y divide-border">
          {heroes.map((s, i) => (
            <li key={s.student_id ?? i} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 transition-colors">
              <div className={cn('w-7 h-7 rounded-full border border-bank-virtue-border bg-bank-virtue-soft text-bank-virtue-ink flex items-center justify-center flex-shrink-0 text-xs font-bold')}>
                {MEDALS[i]}
              </div>
              <PersonAvatar name={s.name} photoUrl={s.photo_url} size="sm" className="w-8 h-8 rounded-full flex-shrink-0 border border-bank-virtue-border" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-foreground truncate">{s.name}</p>
                <div className="flex items-center gap-1">
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {s.class} · {s.deeds_count} ครั้ง
                  </p>
                </div>
              </div>
              <div className="text-right flex-shrink-0 tabular-nums">
                <span className="block text-xs font-extrabold text-bank-virtue-ink">
                  +{s.total_xp.toLocaleString('th-TH')}
                  <span className="text-[10px] font-normal text-muted-foreground ml-0.5">คะแนน</span>
                </span>
                <span className="block text-[10px] font-medium text-bank-waste-ink">
                  แลกได้ {s.available_points.toLocaleString('th-TH')}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Footer link */}
      <div className="px-4 py-2.5 border-t border-bank-virtue-border bg-bank-virtue-soft">
        <Link to="/virtue-bank" className="text-xs text-bank-virtue-ink hover:underline flex items-center justify-between font-bold">
          <span className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> ดูธนาคารความดีทั้งหมด
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};


const categoryLinks = [
  { label: 'ข่าวประชาสัมพันธ์', href: '/news', color: 'text-blue-700', dot: 'bg-blue-500' },
  { label: 'กิจกรรม', href: '/news', color: 'text-green-700', dot: 'bg-green-500' },
  { label: 'ผลงานนักเรียน', href: '/news', color: 'text-primary', dot: 'bg-accent' },
  { label: 'บทความ', href: '/news', color: 'text-orange-700', dot: 'bg-orange-500' },
  { label: 'ประกาศจัดซื้อจัดจ้าง', href: '/news', color: 'text-red-700', dot: 'bg-red-500' },
];

import { useQuery } from '@tanstack/react-query';
import { pageViewsService, type VisitorStats } from '@/services/page-views.service';

export const useHomeRightBlocks = () => {
  const { settings } = useSchoolSettings();
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const { data: visitorStats = { today: 0, yesterday: 0, thisWeek: 0, thisMonth: 0, thisYear: 0, total: 0 } } = useQuery<VisitorStats>({
    queryKey: ['visitor-stats'],
    queryFn: () => pageViewsService.getStats(),
    staleTime: 60_000,
    retry: false,
  });
  const [documents, setDocuments] = useState<{ id: string; title: string; category: string | null; file_url: string }[]>([]);

  useEffect(() => {
    // Fetch real school photos: gallery_albums first → news cover_image fallback → empty (placeholder UI)
    (async () => {
      const { data: galleryData } = await supabase
        .from('gallery_albums')
        .select('cover_image_url')
        .eq('is_published', true)
        .not('cover_image_url', 'is', null)
        .order('created_at', { ascending: false })
        .limit(6);

      const galleryUrls = (galleryData ?? [])
        .map((g) => g.cover_image_url)
        .filter((url): url is string => Boolean(url));

      if (galleryUrls.length > 0) {
        setGalleryImages(galleryUrls);
        return;
      }

      const { data: newsData } = await supabase
        .from('news')
        .select('cover_image_url')
        .eq('published', true)
        .not('cover_image_url', 'is', null)
        .order('created_at', { ascending: false })
        .limit(6);

      const newsUrls = (newsData ?? [])
        .map((n) => n.cover_image_url)
        .filter((url): url is string => Boolean(url));

      setGalleryImages(newsUrls);
    })();

    // Fetch documents (schema: is_published + no `category` string — use category_id FK)
    supabase
      .from('documents')
      .select('id, title, file_url')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(5)
      .then(({ data }) => {
        const mapped = data && data.length > 0
          ? data.map((d) => ({ id: d.id, title: d.title, category: null, file_url: d.file_url ?? '#' }))
          : DUMMY_DOCS_RIGHT;
        setDocuments(mapped);
      });
  }, []);

  const getSocialIcon = (platform: string) => {
    switch (platform) {
      case 'facebook': return { icon: Facebook, color: 'text-blue-600', label: 'Facebook' };
      case 'youtube': return { icon: Youtube, color: 'text-red-600', label: 'YouTube' };
      case 'instagram': return { icon: Instagram, color: 'text-rose-600', label: 'Instagram' };
      case 'line': return { icon: MessageCircle, color: 'text-green-600', label: 'LINE' };
      default: return { icon: LinkIcon, color: 'text-gray-600', label: platform };
    }
  };

  const rawOrder = settings.homepage_right_widgets;
  const widgetOrder: string[] = rawOrder
    ? (() => { try { return JSON.parse(rawOrder); } catch { return ['categories','gallery','services','social','stats','waste_bank','savings_bank','virtue_bank']; } })()
    : ['categories','gallery','services','social','stats','waste_bank','savings_bank','virtue_bank'];

  const categoriesWidget = (
    <div key="categories" className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
      <div className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-2">รายการหมวดหมู่</div>
      <ul className="divide-y divide-gray-100">
        {categoryLinks.map((c) => (
          <li key={c.label}>
            <Link to={c.href} className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted transition-colors group">
              <span className={`w-2 h-2 rounded-full ${c.dot} flex-shrink-0`} />
              <span className={`${c.color} group-hover:underline`}>{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const galleryWidget = (
    <motion.div
      key="gallery"
      initial="hidden"
      animate="visible"
      variants={staggerContainerVariants}
      className="bg-card border border-border rounded-lg shadow-sm overflow-hidden"
    >
      <div className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 flex items-center gap-1.5">
        <Image className="w-3.5 h-3.5" /> คลังรูปภาพ
      </div>
      {galleryImages.length > 0 ? (
        <div className="grid grid-cols-3 gap-0.5 p-1">
          {galleryImages.slice(0, 6).map((url, i) => (
            <motion.div key={i} variants={fadeInVariants} whileHover={{ scale: 1.05 }}>
              <Link to="/gallery" className="block aspect-square overflow-hidden rounded">
                <img src={url} alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-500" />
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="px-4 py-6 text-center bg-muted/30">
          <Image className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
          <p className="text-xs text-muted-foreground">ยังไม่มีรูปภาพ</p>
          <p className="text-[11px] text-muted-foreground/70 mt-0.5">เพิ่มอัลบั้มได้ที่หน้าจัดการแกลเลอรี่</p>
        </div>
      )}
      <div className="px-3 py-2 border-t border-gray-100">
        <Link to="/gallery" className="text-xs text-primary hover:underline flex items-center gap-1">
          <Image className="w-3 h-3" /> ดูรูปภาพทั้งหมด
        </Link>
      </div>
    </motion.div>
  );

  const servicesWidget = (
    <div key="services" className="flex flex-col gap-2">
      <Link to="/waste-bank" className="flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg font-semibold text-sm transition-colors shadow-sm">
        <Monitor className="w-5 h-5 flex-shrink-0" /> E-Services
      </Link>
      <Link to="/documents" className="flex items-center gap-3 bg-orange-500 hover:bg-orange-600 text-white px-4 py-3 rounded-lg font-semibold text-sm transition-colors shadow-sm">
        <LinkIcon className="w-5 h-5 flex-shrink-0" /> เอกสารดาวน์โหลด
      </Link>
      {settings.footer_service_1_url && settings.footer_service_1_url !== '#' && (
        <a href={settings.footer_service_1_url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-3 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg font-semibold text-sm transition-colors shadow-sm">
          <LinkIcon className="w-5 h-5 flex-shrink-0" />{settings.footer_service_1_name || 'Links'}
        </a>
      )}
      {settings.footer_service_2_url && settings.footer_service_2_url !== '#' && (
        <a href={settings.footer_service_2_url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-3 bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-3 rounded-lg font-semibold text-sm transition-colors shadow-sm">
          <LinkIcon className="w-5 h-5 flex-shrink-0" />{settings.footer_service_2_name || 'Links'}
        </a>
      )}
    </div>
  );

  const socialLinksToShow = settings.social_links && settings.social_links.length > 0
    ? settings.social_links
    : DUMMY_SOCIAL;
  const socialIsDummy = !(settings.social_links && settings.social_links.length > 0);
  const socialWidget = (
    <div key="social" className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
      <div className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-2">โซเชียลมีเดีย</div>
      <div className="p-3 flex flex-wrap gap-2">
        {socialLinksToShow.map((link, i) => {
          const { icon: Icon, color, label } = getSocialIcon(link.platform);
          return (
            <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-xs font-medium">
              <Icon className={`w-4 h-4 ${color}`} />
              <span className="text-gray-700">{label}</span>
            </a>
          );
        })}
      </div>
      {socialIsDummy && (
        <div className="px-3 pb-2 text-[10px] text-gray-400">(ตัวอย่าง — ตั้งค่า URL ใน Admin)</div>
      )}
    </div>
  );

  const statsWidget = (
    <div key="stats" className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
      <div className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 flex items-center gap-1.5">
        <Users className="w-3.5 h-3.5" /> สถิติผู้เข้าชม
      </div>
      <ul className="divide-y divide-gray-100">
        {[
          { label: 'ผู้ใช้งานวันนี้', value: visitorStats.today, icon: '🟢' },
          { label: 'ผู้ใช้งานเมื่อวาน', value: visitorStats.yesterday, icon: '🌙' },
          { label: 'ผู้ใช้งานเดือนนี้', value: visitorStats.thisMonth, icon: '📅' },
          { label: 'ผู้ใช้งานปีนี้', value: visitorStats.thisYear, icon: '📆' },
          { label: 'ผู้ใช้ทั้งหมด', value: visitorStats.total, icon: '👥' },
        ].map((stat) => (
          <li key={stat.label} className="flex items-center justify-between px-3 py-2 text-xs">
            <span className="text-gray-600 flex items-center gap-1.5"><span>{stat.icon}</span>{stat.label}</span>
            <span className="font-bold text-primary">{stat.value.toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const documentsWidget = (
    <div key="documents" className="bg-card border border-border rounded-lg shadow-sm overflow-hidden">
      <div className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 flex items-center gap-1.5">
        <FileText className="w-3.5 h-3.5" /> เอกสารล่าสุด
      </div>
      <div className="divide-y divide-gray-100">
        {documents.map((doc) => (
          <a key={doc.id} href={doc.file_url} target="_blank" rel="noreferrer"
            className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 transition-colors">
            <span className="text-sm flex-shrink-0">📄</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-800 truncate">{doc.title}</p>
              {doc.category && <p className="text-[10px] text-gray-500">{doc.category}</p>}
            </div>
          </a>
        ))}
      </div>
      <div className="px-3 py-2 border-t border-gray-100">
        <Link to="/documents" className="text-xs text-primary hover:underline flex items-center gap-1">
          ดูเอกสารทั้งหมด <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );

  const widgetMap: Record<string, JSX.Element | null> = {
    categories: categoriesWidget,
    gallery: galleryWidget,
    services: servicesWidget,
    social: socialWidget,
    stats: statsWidget,
    documents: documentsWidget,
    waste_bank: <WasteBankWidget key="waste_bank" />,
    savings_bank: <SavingsBankWidget key="savings_bank" />,
    virtue_bank: <VirtueBankWidget key="virtue_bank" />,
  };

  return widgetMap;
};
