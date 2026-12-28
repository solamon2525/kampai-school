import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FileText, ExternalLink, Play, Type, Download, Eye, PlayCircle, Maximize2,
    GripVertical, Gamepad2, Pin, Loader2, BookOpenCheck,
} from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
    educationalHubService,
    formatFileSize,
    youtubeThumbnail,
    type EduHubItem,
} from '@/services/educational-hub.service';
import { GameDemoPreview } from './GameDemoPreview';
import { GameCoverThumb } from './GameCoverThumb';
import { IndicatorMarqueeStrip } from './IndicatorMarqueeStrip';
import { useGamePreviewTiming } from '@/hooks/useGamePreviewTiming';
import type { GameCardIndicator } from '@/services/curriculum.service';
import type { ViewMode } from '@/hooks/useViewMode';
import { isWorksheetItem, type PairedHubLink } from '@/lib/edu-hub-worksheet-pairs';
import type { LessonPackItem, TeachingMediaUnit } from '@/services/lesson-packs.service';

// Older published rows can have a game_slug before external_url is backfilled.
// Keep those cards actionable instead of showing a dead external-link icon.
const LEGACY_PUBLIC_GAME_PATHS: Record<string, string> = {
    'cross-math-worksheet': '/games/math/cross-math-worksheet.html',
    'thai-story-writing-worksheet': '/games/thai/thai-story-writing-worksheet.html',
};

const LEGACY_PUBLIC_TITLE_PATHS: Array<[string, string]> = [
    ['ตารางคณิตศาสตร์ไขว้', '/games/math/cross-math-worksheet.html'],
    ['แต่งเรื่องจากคำบังคับและคัดลายมือ', '/games/thai/thai-story-writing-worksheet.html'],
];

const resolveItemHref = (item: Pick<EduHubItem, 'external_url' | 'game_slug' | 'item_type' | 'title'>) => {
    if (item.external_url) return item.external_url;
    if (item.item_type !== 'link') return null;
    if (item.game_slug && LEGACY_PUBLIC_GAME_PATHS[item.game_slug]) {
        return LEGACY_PUBLIC_GAME_PATHS[item.game_slug];
    }
    return LEGACY_PUBLIC_TITLE_PATHS.find(([needle]) => item.title.includes(needle))?.[1] ?? null;
};

interface Props {
    item: EduHubItem;
    viewMode?: ViewMode;
    /** Admin-only — shows a drag handle and registers with parent SortableContext */
    editable?: boolean;
    /** ปักหมุดคลังเกม (global) */
    libraryPinned?: boolean;
    showLibraryPinControl?: boolean;
    onToggleLibraryPin?: () => void;
    libraryPinLoading?: boolean;
    /** ตัวชี้วัดที่ผูกกับเกม (จาก batch query ของ parent) */
    linkedIndicators?: GameCardIndicator[];
    categoryKey?: string | null;
    pairedLink?: PairedHubLink | null;
    teachingUnit?: TeachingMediaUnit | null;
}

export const EduHubItemCard = ({
    item: originalItem,
    viewMode = 'grid',
    editable = false,
    libraryPinned = false,
    showLibraryPinControl = false,
    onToggleLibraryPin,
    libraryPinLoading = false,
    linkedIndicators,
    categoryKey = null,
    pairedLink = null,
    teachingUnit = null,
}: Props) => {
    // Redefine item with backward compatibility mapping
    const item = originalItem.game_slug === 'multiply-rally' || originalItem.external_url?.includes('/multiply-rally/')
        ? {
            ...originalItem,
            game_slug: originalItem.game_slug === 'multiply-rally' ? 'math-rally' : originalItem.game_slug,
            external_url: originalItem.external_url?.replace('/multiply-rally/', '/math-rally/') || null,
            thumbnail_url: originalItem.thumbnail_url?.replace('/multiply-rally/', '/math-rally/') || null,
          }
        : originalItem;
    const [openDialog, setOpenDialog] = useState(false);
    const [embedOpen, setEmbedOpen] = useState(false);
    const navigate = useNavigate();

    // Sortable — always called (hook ordering), no-op when not editable
    const sortable = useSortable({ id: item.id, disabled: !editable });
    const sortableStyle: React.CSSProperties = {
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
        opacity: sortable.isDragging ? 0.5 : 1,
    };

    const isCompact = viewMode === 'compact';
    const isSpotlight = viewMode === 'spotlight';
    const showFooterStrips = !isCompact;

    const trackView = () => {
        void Promise.resolve(educationalHubService.incrementView(item.id)).catch(() => {});
    };
    const trackDownload = () => {
        void Promise.resolve(educationalHubService.incrementDownload(item.id)).catch(() => {});
    };

    const playHref = item.game_slug === 'english-quest'
        ? '/english-quest'
        : item.tracked_game && item.game_slug ? `/play/${item.game_slug}` : null;
    const resolvedExternalHref = resolveItemHref(item);
    const mediaHref = playHref || (item.item_type === 'file' ? item.file_url
        : item.item_type === 'link' ? resolvedExternalHref : null);
    const isWorksheet = isWorksheetItem(resolvedExternalHref, categoryKey);
    const mediaLabel = <><PlayCircle className="h-3.5 w-3.5 mr-1" />{isWorksheet ? 'เปิดใบงาน' : 'เปิดสื่อ'}</>;

    const openExternalSafely = (url: string) => {
        const opened = window.open(url, '_blank', 'noopener,noreferrer');
        if (!opened) {
            window.location.assign(url);
        }
    };

    const handleClick = () => {
        if (playHref) {
            trackView();
            navigate(playHref);
            return;
        }
        if (item.item_type === 'file' && item.file_url) {
            trackDownload();
            openExternalSafely(item.file_url);
        } else if (item.item_type === 'link' && resolvedExternalHref) {
            trackView();
            // For external links, default click opens in new tab (with fallback if popup blocked).
            openExternalSafely(resolvedExternalHref);
        } else if (item.item_type === 'youtube' || item.item_type === 'text') {
            trackView();
            setOpenDialog(true);
        }
    };

    const handleLibraryPinClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onToggleLibraryPin?.();
    };

    const handleEmbedClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        trackView();
        setEmbedOpen(true);
    };

    const openUnitResource = (e: React.MouseEvent, resource: LessonPackItem) => {
        e.stopPropagation();
        const resourceItem = resource.item;
        if (!resourceItem) return;
        void Promise.resolve(educationalHubService.incrementView(resource.edu_hub_item_id)).catch(() => {});
        if (resourceItem.tracked_game && resourceItem.game_slug) {
            navigate(`/play/${resourceItem.game_slug}`);
            return;
        }
        const href = resourceItem.file_url || resourceItem.external_url;
        if (href) window.open(href, '_blank', 'noopener,noreferrer');
    };

    const hasResourceTarget = (resource: LessonPackItem) => Boolean(
        resource.item?.file_url
        || resource.item?.external_url
        || (resource.item?.tracked_game && resource.item?.game_slug),
    );
    const worksheetResources = teachingUnit?.worksheets.filter(hasResourceTarget) ?? [];
    const gameResources = teachingUnit?.games.filter(hasResourceTarget) ?? [];
    const fallbackPair = worksheetResources.length === 0 ? pairedLink : null;

    // ─── COMPACT view: single-row list item ────────────────────────────
    if (isCompact) {
        return (
            <>
                <Card
                    ref={sortable.setNodeRef}
                    style={sortableStyle}
                    data-edu-hub-item-id={item.id}
                    data-edu-hub-item-title={item.title}
                    data-edu-hub-item-subject={item.subject ?? ''}
                    data-edu-hub-pinned={libraryPinned ? 'true' : 'false'}
                    onClick={handleClick}
                    className="group cursor-pointer flex items-center gap-3 p-2.5 hover:shadow-sm transition-all hover:bg-accent/30"
                >
                    {editable && (
                        <button
                            type="button"
                            {...sortable.attributes}
                            {...sortable.listeners}
                            onClick={(e) => e.stopPropagation()}
                            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none shrink-0"
                            aria-label="ลากเพื่อจัดลำดับ"
                        >
                            <GripVertical className="h-4 w-4" />
                        </button>
                    )}
                    <CompactThumb item={item} />
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                            <TypeIcon item={item} />
                            <h4 className="font-medium text-sm text-foreground truncate group-hover:text-primary transition-colors">
                                {item.title}
                            </h4>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                            {item.subject && <span>{item.subject}</span>}
                            {item.subject && <span>·</span>}
                            <span className="inline-flex items-center gap-0.5">
                                <Eye className="h-3 w-3" />{item.view_count}
                            </span>
                        </div>
                    </div>
                    <CardActions
                        item={item}
                        onEmbed={item.item_type === 'link' ? handleEmbedClick : undefined}
                        libraryPinned={libraryPinned}
                        showLibraryPinControl={showLibraryPinControl}
                        onToggleLibraryPin={onToggleLibraryPin ? handleLibraryPinClick : undefined}
                        libraryPinLoading={libraryPinLoading}
                        compact
                    />
                    <TeachingUnitActions
                        worksheets={worksheetResources}
                        games={gameResources}
                        fallbackPair={fallbackPair}
                        compact
                        onOpenResource={openUnitResource}
                    />
                </Card>
                <DetailDialog item={item} open={openDialog} onOpenChange={setOpenDialog} />
                <EmbedDialog item={item} href={resolvedExternalHref} open={embedOpen} onOpenChange={setEmbedOpen} />
            </>
        );
    }

    // ─── GRID + SPOTLIGHT view: card layout ────────────────────────────

    return (
        <>
            <Card
                ref={sortable.setNodeRef}
                style={sortableStyle}
                data-edu-hub-item-id={item.id}
                data-edu-hub-item-title={item.title}
                data-edu-hub-item-subject={item.subject ?? ''}
                data-edu-hub-pinned={libraryPinned ? 'true' : 'false'}
                onClick={handleClick}
                className={cn(
                    'group cursor-pointer overflow-hidden hover:shadow-md transition-all hover:-translate-y-0.5 relative flex flex-col h-full',
                    isSpotlight && 'shadow-sm',
                    sortable.isDragging && 'ring-2 ring-primary',
                )}
            >
                {/* Drag handle overlay (top-left, admin only) */}
                {editable && (
                    <button
                        type="button"
                        {...sortable.attributes}
                        {...sortable.listeners}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-2 left-2 z-10 h-7 w-7 rounded-full bg-background/90 backdrop-blur flex items-center justify-center shadow-sm hover:bg-background hover:scale-110 transition-transform cursor-grab active:cursor-grabbing touch-none"
                        aria-label="ลากเพื่อจัดลำดับ"
                        title="ลากเพื่อจัดลำดับ"
                    >
                        <GripVertical className="h-3.5 w-3.5 text-foreground" />
                    </button>
                )}

                {/* Embed and library pin actions (top-right) */}
                <div className="absolute top-2 right-2 z-10 flex gap-1">
                    {item.item_type === 'link' && resolvedExternalHref && (
                        <button
                            type="button"
                            onClick={handleEmbedClick}
                            className="h-7 w-7 rounded-full bg-background/90 backdrop-blur flex items-center justify-center shadow-sm hover:bg-background hover:scale-110 transition-transform"
                            aria-label="เล่นในหน้านี้"
                            title="เล่นในหน้านี้"
                        >
                            <Maximize2 className="h-3.5 w-3.5 text-foreground" />
                        </button>
                    )}
                    {showLibraryPinControl && onToggleLibraryPin && (
                        <button
                            type="button"
                            onClick={handleLibraryPinClick}
                            disabled={libraryPinLoading}
                            className="h-7 w-7 rounded-full bg-background/90 backdrop-blur flex items-center justify-center shadow-sm hover:bg-background hover:scale-110 transition-transform disabled:opacity-60"
                            aria-label={libraryPinned ? 'ปลดหมุดคลัง' : 'ปักหมุดคลัง'}
                            aria-pressed={libraryPinned}
                            title={libraryPinned ? 'ปลดหมุดคลัง (มีผลทุกเครื่อง)' : 'ปักหมุดคลัง (มีผลทุกเครื่อง)'}
                        >
                            {libraryPinLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                            ) : (
                                <Pin
                                    className={cn(
                                        'h-3.5 w-3.5 transition-colors',
                                        libraryPinned ? 'fill-primary text-primary' : 'text-muted-foreground',
                                    )}
                                />
                            )}
                        </button>
                    )}
                </div>

                {/* Media preview */}
                <div className="shrink-0">
                    <ItemThumbnail item={item} cornerBadge={item.corner_badge} />
                </div>

                {/* Body — ชื่อ/แท็กสูงคงที่ แถบตัวชี้วัดอยู่ footer ล่างการ์ดเสมอ */}
                <div
                    className={cn(
                        'flex-1 min-h-0 flex flex-col px-3 pt-3 pb-0',
                        isSpotlight && 'px-4 pt-4',
                    )}
                >
                    <div className="flex items-start justify-between gap-2 shrink-0">
                        <h4
                            className={cn(
                                'font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors flex-1 min-w-0',
                                isSpotlight ? 'text-base min-h-[2.75rem]' : 'text-sm min-h-[2.5rem]',
                            )}
                        >
                            {item.title}
                        </h4>
                        {resolvedExternalHref ? (
                            <a
                                href={resolvedExternalHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`เปิด ${item.title}`}
                                title="เปิดสื่อในแท็บใหม่"
                                className="shrink-0 text-muted-foreground hover:text-primary"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    trackView();
                                }}
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                        ) : <TypeIcon item={item} />}
                    </div>
                    {item.description && (
                        <p
                            className={cn(
                                'text-muted-foreground shrink-0 mt-1',
                                isSpotlight ? 'text-sm line-clamp-3' : 'text-xs line-clamp-2',
                            )}
                        >
                            {item.description}
                        </p>
                    )}

                    <div className="flex-1 min-h-0" aria-hidden />

                    {/* Meta row — เผื่อ 2 แถวแท็ก */}
                    <div
                        className={cn(
                            'shrink-0 flex items-end justify-between pt-1 text-[10px] text-muted-foreground gap-2',
                            isSpotlight ? 'min-h-[3rem]' : 'min-h-[2.5rem]',
                        )}
                    >
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {item.subject && <Badge variant="outline" className="text-[10px]">{item.subject}</Badge>}
                            {isWorksheetItem(item.external_url, categoryKey) && (
                                <Badge variant="secondary" className="gap-1 text-[10px]">
                                    <FileText className="h-3 w-3" />
                                    พิมพ์ได้ · A4
                                </Badge>
                            )}
                            {item.tracked_game && (
                                <Badge variant="secondary" className="gap-1 text-[10px]">
                                    <Gamepad2 className="h-3 w-3" />
                                    เก็บคะแนน
                                </Badge>
                            )}
                            {libraryPinned && (
                                <Badge variant="outline" className="gap-1 text-[10px] border-primary/40 text-primary">
                                    <Pin className="h-3 w-3" />
                                    ปักหมุด
                                </Badge>
                            )}
                            {teachingUnit && (
                                <Badge variant="outline" className="gap-1 text-[10px] border-primary/40 text-primary">
                                    <BookOpenCheck className="h-3 w-3" />
                                    {worksheetResources.length > 0 ? 'หน่วยพร้อมสอน' : 'กำลังเติมทรัพยากร'}
                                </Badge>
                            )}
                            {item.grade_levels?.slice(0, 2).map((g) => (
                                <Badge key={g} variant="outline" className="text-[10px]">{g}</Badge>
                            ))}
                            {item.tags?.slice(0, isSpotlight ? 4 : 2).map((t) => (
                                <Badge key={t} variant="secondary" className="text-[10px]">#{t}</Badge>
                            ))}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <ActionStat item={item} />
                        </div>
                    </div>

                    {(categoryKey === 'media' || categoryKey === 'worksheets' || isWorksheet || teachingUnit || fallbackPair) && (
                        <div className="shrink-0 flex flex-wrap gap-2 py-2 border-t border-border/70 mt-2">
                            <Button
                                asChild={Boolean(mediaHref)}
                                size="sm"
                                className="h-11 text-sm font-semibold"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (!mediaHref) handleClick();
                                    else if (item.item_type === 'file' && !playHref) trackDownload();
                                    else trackView();
                                }}
                            >
                                {mediaHref ? (
                                    <a href={mediaHref} target="_blank" rel="noopener noreferrer" title={isWorksheet ? 'เปิดใบงานในแท็บใหม่' : 'เปิดสื่อในแท็บใหม่'}>
                                        {mediaLabel}
                                    </a>
                                ) : mediaLabel}
                            </Button>
                            <TeachingUnitActions
                                worksheets={worksheetResources}
                                games={gameResources}
                                fallbackPair={fallbackPair}
                                onOpenResource={openUnitResource}
                            />
                        </div>
                    )}
                </div>

                {showFooterStrips && (
                    <div className="shrink-0 px-3 pt-1 pb-2 border-t border-border flex flex-col gap-px">
                        <IndicatorMarqueeStrip indicators={linkedIndicators ?? []} />
                    </div>
                )}
            </Card>

            <DetailDialog item={item} open={openDialog} onOpenChange={setOpenDialog} />
            <EmbedDialog item={item} href={resolvedExternalHref} open={embedOpen} onOpenChange={setEmbedOpen} />
        </>
    );
};

// ─── AR game slugs ─────────────────────────────────────────────────────────
// เกมที่ใช้กล้อง/AR ในการเล่น — แสดง badge "AR" บนมุมการ์ด
const AR_GAME_SLUGS = new Set([
    'ar-zone-quiz',
    'english-ar-quiz',
    'hands-up-quiz',
    'jump-even-odd',
    'energy-rocket',
    'catch-numbers',
    'digestive-ar',
    'math-move-quiz',
    'balloon-burst',
    'multiply-burst',
    'ar-calibration',
    'math-hand-raising',
    'fraction-garden-ar',
    'fraction-adventure',
]);

const ArBadge = ({ text }: { text: string }) => (
    <div
        aria-label={`ป้าย ${text}`}
        title={`รายการนี้มีป้าย ${text}`}
        style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 82,
            height: 82,
            overflow: 'hidden',
            zIndex: 10,
            pointerEvents: 'none',
        }}
    >
        <div
            style={{
                position: 'absolute',
                top: -2,
                left: -2,
                width: 0,
                height: 0,
                borderStyle: 'solid',
                borderWidth: '78px 78px 0 0',
                borderColor: 'rgba(220,38,38,0.95) transparent transparent transparent',
                filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.5))',
            }}
        />
        <span
            style={{
                position: 'absolute',
                top: text.length > 3 ? 12 : 9,
                left: text.length > 3 ? 2 : 3,
                color: '#ffffff',
                fontWeight: 900,
                fontSize: text.length > 3 ? 16 : text.length > 2 ? 20 : 24,
                letterSpacing: '0.06em',
                lineHeight: 1,
                transform: 'rotate(-45deg)',
                transformOrigin: 'center center',
                textShadow: '0 2px 4px rgba(0,0,0,0.7)',
                userSelect: 'none',
            }}
        >
            {text}
        </span>
    </div>
);

// ─── Sub-components ─────────────────────────────────────────────────────────

const TeachingUnitActions = ({
    worksheets,
    games,
    fallbackPair,
    compact = false,
    onOpenResource,
}: {
    worksheets: LessonPackItem[];
    games: LessonPackItem[];
    fallbackPair: PairedHubLink | null;
    compact?: boolean;
    onOpenResource: (event: React.MouseEvent, resource: LessonPackItem) => void;
}) => (
    <>
        {worksheets.map((resource, index) => (
            <Button
                key={resource.id}
                type="button"
                size={compact ? 'icon' : 'sm'}
                variant="outline"
                className={compact ? 'h-11 w-11' : 'h-11 text-sm font-semibold'}
                title={resource.item?.title ?? 'เปิดใบงาน'}
                aria-label={resource.item?.title ?? 'เปิดใบงาน'}
                onClick={(event) => onOpenResource(event, resource)}
            >
                <FileText className={compact ? 'h-4 w-4' : 'h-3.5 w-3.5 mr-1'} />
                {!compact && (worksheets.length > 1 ? `ใบงาน ${index + 1}` : 'เปิดใบงาน')}
            </Button>
        ))}
        {games.map((resource, index) => (
            <Button
                key={resource.id}
                type="button"
                size={compact ? 'icon' : 'sm'}
                variant="secondary"
                className={compact ? 'h-11 w-11' : 'h-11 text-sm font-semibold'}
                title={resource.item?.title ?? 'เล่นเกม'}
                aria-label={resource.item?.title ?? 'เล่นเกม'}
                onClick={(event) => onOpenResource(event, resource)}
            >
                <Gamepad2 className={compact ? 'h-4 w-4' : 'h-3.5 w-3.5 mr-1'} />
                {!compact && (games.length > 1 ? `เกม ${index + 1}` : 'เล่นเกม')}
            </Button>
        ))}
        {fallbackPair && (
            <Button
                type="button"
                size={compact ? 'icon' : 'sm'}
                variant="outline"
                className={compact ? 'h-11 w-11' : 'h-11 text-sm font-semibold'}
                title={fallbackPair.label}
                aria-label={fallbackPair.label}
                onClick={(event) => {
                    event.stopPropagation();
                    window.open(fallbackPair.href, '_blank', 'noopener,noreferrer');
                }}
            >
                {fallbackPair.kind === 'worksheet' ? (
                    <FileText className={compact ? 'h-4 w-4' : 'h-3.5 w-3.5 mr-1'} />
                ) : (
                    <ExternalLink className={compact ? 'h-4 w-4' : 'h-3.5 w-3.5 mr-1'} />
                )}
                {!compact && fallbackPair.label}
            </Button>
        )}
    </>
);

const CardActions = ({
    item,
    onEmbed,
    libraryPinned = false,
    showLibraryPinControl = false,
    onToggleLibraryPin,
    libraryPinLoading = false,
    compact,
}: {
    item: EduHubItem;
    onEmbed?: (e: React.MouseEvent) => void;
    libraryPinned?: boolean;
    showLibraryPinControl?: boolean;
    onToggleLibraryPin?: (e: React.MouseEvent) => void;
    libraryPinLoading?: boolean;
    compact?: boolean;
}) => (
    <div className="flex items-center gap-1 shrink-0">
        {item.item_type === 'link' && onEmbed && (
            <Button
                size="icon"
                variant="ghost"
                onClick={onEmbed}
                className={compact ? 'h-7 w-7' : 'h-8 w-8'}
                title="เล่นในหน้านี้"
            >
                <PlayCircle className="h-4 w-4" />
            </Button>
        )}
        {showLibraryPinControl && onToggleLibraryPin && (
            <Button
                size="icon"
                variant="ghost"
                onClick={onToggleLibraryPin}
                disabled={libraryPinLoading}
                className={compact ? 'h-7 w-7' : 'h-8 w-8'}
                title={libraryPinned ? 'ปลดหมุดคลัง' : 'ปักหมุดคลัง'}
                aria-pressed={libraryPinned}
            >
                {libraryPinLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                    <Pin
                        className={cn(
                            'h-4 w-4',
                            libraryPinned ? 'fill-primary text-primary' : 'text-muted-foreground',
                        )}
                    />
                )}
            </Button>
        )}
    </div>
);

const CompactThumb = ({ item }: { item: EduHubItem }) => {
    if (item.thumbnail_url) {
        return (
            <img
                src={item.thumbnail_url}
                alt=""
                loading="lazy"
                className="h-10 w-14 object-contain bg-muted rounded shrink-0"
            />
        );
    }
    if (item.item_type === 'youtube' && item.youtube_id) {
        return (
            <img
                src={youtubeThumbnail(item.youtube_id, 'hq')}
                alt=""
                loading="lazy"
                className="h-10 w-14 object-cover rounded shrink-0"
            />
        );
    }
    return <div className="h-10 w-14 bg-muted rounded shrink-0" />;
};

const ItemThumbnail = ({ item, cornerBadge }: { item: EduHubItem; cornerBadge?: string | null }) => {
    const { coverMs, videoMs, coverRound2MinMs, coverRound2MaxMs } = useGamePreviewTiming();
    const badgeText = cornerBadge || (!!item.game_slug && AR_GAME_SLUGS.has(item.game_slug) ? 'AR' : null);
    const buildBadge = item.build_version && item.build_updated_at
        ? `Build ${item.build_version} · ${new Intl.DateTimeFormat('th-TH', {
            day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit',
        }).format(new Date(item.build_updated_at))}`
        : null;
    if (item.thumbnail_url) {
        // กริดวิดีโอ: มีรูปปก + คลิปเดโม → สลับปก ↔ วิดีโอวนซ้ำ (จังหวะจากหลังบ้าน)
        if (item.preview_video_url) {
            return (
                <div className="relative">
                    <GameDemoPreview
                        cover={item.thumbnail_url}
                        video={item.preview_video_url}
                        title={item.title}
                        coverMs={coverMs}
                        videoMs={videoMs}
                        coverRound2MinMs={coverRound2MinMs}
                        coverRound2MaxMs={coverRound2MaxMs}
                    />
                    {badgeText && <ArBadge text={badgeText} />}
                    {buildBadge && <BuildBadge text={buildBadge} />}
                </div>
            );
        }
        return (
            <div className="relative">
                <GameCoverThumb src={item.thumbnail_url!} alt={item.title} />
                {badgeText && <ArBadge text={badgeText} />}
                {buildBadge && <BuildBadge text={buildBadge} />}
            </div>
        );
    }

    if (item.item_type === 'youtube' && item.youtube_id) {
        return (
            <div className="aspect-video w-full overflow-hidden bg-black relative">
                <img
                    src={youtubeThumbnail(item.youtube_id, 'hq')}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                    <div className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center shadow-lg">
                        <Play className="h-5 w-5 text-white fill-white ml-0.5" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            className={cn(
                'aspect-video w-full flex items-center justify-center',
                item.item_type === 'file' && 'bg-primary/5',
                item.item_type === 'link' && 'bg-accent/10',
                item.item_type === 'text' && 'bg-muted/40',
            )}
        >
            {item.item_type === 'file' && <FileText className="h-12 w-12 text-primary/60" />}
            {item.item_type === 'link' && <ExternalLink className="h-12 w-12 text-accent-foreground/60" />}
            {item.item_type === 'text' && <Type className="h-12 w-12 text-muted-foreground/60" />}
        </div>
    );
};

const BuildBadge = ({ text }: { text: string }) => (
    <span className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-0.75rem)] truncate rounded-md border border-border/70 bg-background/90 px-2 py-1 text-[10px] font-semibold leading-none text-foreground shadow-sm backdrop-blur-sm">
        {text}
    </span>
);

const TypeIcon = ({ item }: { item: EduHubItem }) => {
    const cls = 'h-3.5 w-3.5 flex-shrink-0 text-muted-foreground';
    if (item.item_type === 'file') return <FileText className={cls} />;
    if (item.item_type === 'link') return <ExternalLink className={cls} />;
    if (item.item_type === 'youtube') return <Play className={cls} />;
    return <Type className={cls} />;
};

const ActionStat = ({ item }: { item: EduHubItem }) => {
    if (item.item_type === 'file') {
        return (
            <span className="inline-flex items-center gap-1 shrink-0">
                <Download className="h-3 w-3" />
                {item.file_size ? formatFileSize(item.file_size) : 'ดาวน์โหลด'}
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 shrink-0">
            <Eye className="h-3 w-3" />
            {item.view_count}
        </span>
    );
};

const DetailDialog = ({
    item, open, onOpenChange,
}: { item: EduHubItem; open: boolean; onOpenChange: (v: boolean) => void }) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl">
            <DialogHeader>
                <DialogTitle>{item.title}</DialogTitle>
            </DialogHeader>
            {item.item_type === 'youtube' && item.youtube_id && (
                <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
                    <iframe
                        src={`https://www.youtube.com/embed/${item.youtube_id}?rel=0`}
                        title={item.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                    />
                </div>
            )}
            {item.item_type === 'text' && item.body_html && (
                <div
                    className="prose prose-sm max-w-none text-foreground"
                    // body_html stored by teachers/admins — same trust level as news.content_html
                    dangerouslySetInnerHTML={{ __html: item.body_html }}
                />
            )}
            {item.description && item.item_type !== 'text' && (
                <p className="text-sm text-muted-foreground">{item.description}</p>
            )}
        </DialogContent>
    </Dialog>
);

const EmbedDialog = ({
    item, href, open, onOpenChange,
}: { item: EduHubItem; href: string | null; open: boolean; onOpenChange: (v: boolean) => void }) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const navigate = useNavigate();

    useEffect(() => {
        const navHandler = (e: MessageEvent) => {
            const d = e.data as { type?: string; to?: string } | undefined;
            if (d?.type === 'navigate' && typeof d.to === 'string' && d.to.startsWith('/')) {
                onOpenChange(false);
                navigate(d.to);
            }
        };
        window.addEventListener('message', navHandler);
        return () => window.removeEventListener('message', navHandler);
    }, [navigate, onOpenChange]);

    const handleIframeLoad = useCallback(() => {
        if (item.tracked_game) return;
        iframeRef.current?.contentWindow?.postMessage({
            type: 'init',
            hubUrl: window.location.pathname,
            media: true,
        }, '*');
    }, [item.tracked_game]);

    if (!href) return null;
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[95vw] w-[95vw] h-[90vh] p-0 flex flex-col gap-0">
                <DialogHeader className="px-4 py-3 border-b border-border">
                    <DialogTitle className="text-base flex items-center justify-between gap-3 pr-8">
                        <span className="truncate">{item.title}</span>
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-normal text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                            <ExternalLink className="h-3 w-3" /> เปิดเต็มจอ
                        </a>
                    </DialogTitle>
                </DialogHeader>
                <iframe
                    ref={iframeRef}
                    src={href}
                    title={item.title}
                    className="flex-1 w-full border-0"
                    sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-modals allow-forms"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; pointer-lock"
                    allowFullScreen
                    onLoad={handleIframeLoad}
                />
            </DialogContent>
        </Dialog>
    );
};
