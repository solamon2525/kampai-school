import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { studentsService, conductService, termService, type ActiveTerm } from '@/services';
import { isRewardDeductionRecord } from '@/lib/conductHelpers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Star, Plus, Minus, Trophy, History, Search, Trash2, Users, Check, Ticket, Award, BookOpen, QrCode, Volume2, VolumeX } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { RecorderSelect, EMPTY_RECORDER, type RecorderValue } from '../shared/RecorderSelect';
import { useAuth } from '@/contexts/AuthProvider';
import { TableSkeleton } from '@/components/ui/loading-skeletons';
import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { StudentQRScanner } from '@/components/shared/StudentQRScanner';
import { ClassroomPrivilegeManager } from './ClassroomPrivilegeManager';
import { VirtueCertificateModal } from './VirtueCertificateModal';
import { VirtuePassportModal } from './VirtuePassportModal';
import {
    PointsConfirmationDialog,
    type PointsConfirmation,
} from '@/components/admin/shared/PointsConfirmationDialog';
import { getFirstName, speakThai, stopThaiSpeech, thaiNumberToWords } from '@/lib/thaiSpeech';
import {
    playConductChime,
    stopConductChime,
    formatConductRecordSpeech,
    formatConductBulkSpeech,
} from '@/lib/conductSound';
import { cn } from '@/lib/utils';

// ===== Constants =====
const CLASS_OPTIONS = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'];

const currentYear = (new Date().getFullYear() + 543).toString();

// Sentinel สำหรับ <Select> ของ radix v2.2+ ที่ห้าม value=""
const ALL = '__all__';

const QUICK_SCORES = [1, 2, 5, 10];

const getCategoryMeta = (cat: string) => conductService.getConductCategoryMeta(cat);

const PRESET_REASONS: Record<'add' | 'deduct', { category: string; reasons: string[] }[]> = {
    add: [
        {
            category: 'responsibility',
            reasons: [
                'ส่งงาน/การบ้านตรงเวลาครบถ้วนเรียบร้อย 📘',
                'ส่งงานตรงเวลาและผลงานมีคุณภาพยอดเยี่ยม ⭐',
                'ปฏิบัติหน้าที่เวรประจำวันอย่างดีเยี่ยม 🧹',
                'ทำความสะอาดเขตพื้นที่รับผิดชอบ (ทำเขตสะอาด) อย่างดีเยี่ยม 🍂',
                'ตั้งใจเรียน มีสมาธิ และมีส่วนร่วมในกิจกรรมการเรียนรู้ 💡',
                'ปฏิบัติภารกิจหรือโครงงานที่ได้รับมอบหมายจนสำเร็จ 🎯',
                'เตรียมอุปกรณ์การเรียนและหนังสือเรียนครบถ้วนพร้อมเรียน ✏️',
                'กระตือรือร้นติดตามทบทวนบทเรียนและซ่อมเสริมงานที่ค้าง 📖',
            ],
        },
        {
            category: 'publicMind',
            reasons: [
                'ช่วยเก็บขยะและดูแลรักษาความสะอาดรอบโรงเรียน 🌱',
                'อาสาช่วยงานโรงเรียน งานกิจกรรม หรือบำเพ็ญประโยชน์ 🏫',
                'อาสาช่วยงานคุณครูด้วยความเต็มใจ 🤝',
                'ช่วยจัดโต๊ะ เก้าอี้ บอร์ด หรือยกของหนักช่วยคุณครู 🪑',
                'ช่วยปิดประตู หน้าต่าง พัดลม และไฟในห้องเรียนก่อนกลับบ้าน 🪟',
                'ช่วยดูแลและสอดส่องความปลอดภัยและทรัพย์สินของโรงเรียน 👁️',
                'มีเมตตาต่อสัตว์ ช่วยดูแลหรือไม่รังแกสัตว์ในโรงเรียน 🐾',
                'ช่วยคัดแยกขยะและนำขยะรีไซเคิลเข้าสู่ธนาคารขยะ ♻️',
            ],
        },
        {
            category: 'discipline',
            reasons: [
                'เข้าแถวเคารพธงชาติตอนเช้าตรงเวลาและมีระเบียบวินัย ⏰',
                'เข้าห้องเรียนตรงเวลาทุกคาบเรียนและเตรียมพร้อมเรียน 🚪',
                'แต่งกายถูกต้องตามระเบียบเรียบร้อย สะอาดตา 👔',
                'เดินแถวอย่างเป็นระเบียบ สำรวม และไม่ส่งเสียงดัง 🚶',
                'ปฏิบัติตามกฎระเบียบและข้อตกลงของห้องเรียนอย่างเคร่งครัด 📜',
                'เข้าแถวซื้ออาหารหรือรับบริการอย่างมีระเบียบตามลำดับคิว 🍽️',
                'เป็นแบบอย่างที่ดีในการรักษาวินัยในแถวและในชั้นเรียน 🌟',
            ],
        },
        {
            category: 'kindness',
            reasons: [
                'ช่วยคุณครูถือของ ยกสิ่งของหนัก หรือช่วยจัดเตรียมของ 🛍️',
                'ช่วยเหลือเพื่อนสอนการบ้านและอธิบายบทเรียนที่ไม่เข้าใจ 📖',
                'มีน้ำใจแบ่งปันขนม ของใช้ หรืออุปกรณ์การเรียนให้เพื่อน ❤️',
                'ดูแลเพื่อนหรือน้องที่ไม่สบาย หรือได้รับบาดเจ็บ พาไปห้องพยาบาล 🩹',
                'ปลอบโยน ให้กำลังใจ และช่วยเหลือเพื่อนเมื่อมีปัญหา 🫂',
                'มีจิตใจโอบอ้อมอารี ช่วยเหลือผู้อื่นโดยไม่หวังสิ่งตอบแทน ✨',
            ],
        },
        {
            category: 'honesty',
            reasons: [
                'เก็บของมีค่าหรือเงินตกหล่นได้แล้วนำส่งคืนครู/เจ้าของ 🪙',
                'ซื่อสัตย์สุจริต ไม่ลอกการบ้าน ไม่ทุจริตการสอบ 📝',
                'กล้าหาญยอมรับความจริงและบอกความจริงเมื่อทำผิด 👤',
                'รักษาคำพูด มีความจริงใจ และปฏิบัติตามสัญญา 🌟',
                'ซื่อตรงต่อหน้าที่ มีคุณธรรมแม้ในเวลาที่ไม่มีใครมอง 👁️',
            ],
        },
        {
            category: 'manners',
            reasons: [
                'ไหว้ทักทายคุณครู บุคลากร และผู้ใหญ่ด้วยความนอบน้อมสวยงาม 🙏',
                'พูดจาสุภาพ ไพเราะ มีหางเสียง (ครับ/ค่ะ) สม่ำเสมอ 🗣️',
                'กล่าวคำว่า "ขอบคุณ" และ "ขอโทษ" อย่างจริงใจเป็นนิสัย ✨',
                'มีสัมมาคารวะ กิริยามารยาทเรียบร้อย สำรวมตามกาลเทศะ 🙇',
                'เป็นผู้ฟังที่ดี ให้เกียรติผู้พูด และยกมือก่อนถามหรือพูดเสมอ 👂',
                'ปฏิบัติตนตามมารยาทไทยอย่างน่าชื่นชม 🌸',
            ],
        },
        {
            category: 'property',
            reasons: [
                'ช่วยตรวจสอบและปิดน้ำ ปิดไฟ ปิดพัดลม และแอร์เพื่อประหยัดพลังงาน 💡',
                'ช่วยจัดเก็บอุปกรณ์การเรียน อุปกรณ์กีฬา และของเล่นเข้าที่อย่างเรียบร้อย ⚽',
                'ช่วยซ่อมแซม จัดระเบียบ หรือดูแลทรัพย์สินของโรงเรียนให้อยู่ในสภาพดี 🧱',
                'แจ้งคุณครูทันทีเมื่อพบอุปกรณ์ สิ่งของ หรืออาคารสถานที่ชำรุดเสียหาย 📢',
                'ใช้อุปกรณ์ส่วนรวมอย่างทะนุถนอมและประหยัดคุ้มค่า 🔨',
            ],
        },
        {
            category: 'hygiene',
            reasons: [
                'แต่งกายสะอาด เรียบร้อย ผม เล็บ มือถูกสุขลักษณะ ✂️',
                'ล้างมือถูกสุขอนามัยก่อนรับประทานอาหารและหลังเข้าห้องน้ำ 🧼',
                'รักษาความสะอาดโต๊ะเรียน เก้าอี้ และบริเวณรอบที่นั่งตนเองเสมอ 🧽',
                'คัดแยกขยะและทิ้งขยะลงถังอย่างถูกต้องสม่ำเสมอ 🗑️',
                'ช่วยดูแลความสะอาดของโรงอาหารหลังรับประทานอาหารเสร็จ (เก็บจาน เช็ดโต๊ะ) 🍽️',
            ],
        },
        {
            category: 'device',
            reasons: [
                'ใช้อุปกรณ์สื่อสาร แท็บเล็ต หรือคอมพิวเตอร์เพื่อค้นคว้าหาความรู้อย่างสร้างสรรค์ 📱',
                'ปฏิบัติตามกฎการใช้อุปกรณ์ดิจิทัลของห้องเรียนอย่างเคร่งครัด 🔒',
                'ช่วยคุณครูดูแล จัดเก็บ และชาร์จแท็บเล็ต/คอมพิวเตอร์เข้าที่อย่างเป็นระเบียบ 💻',
                'ปิดเสียงและเก็บอุปกรณ์สื่อสารตามเวลาที่กำหนดอย่างมีวินัย 🔇',
                'เป็นแบบอย่างในการใช้สื่อออนไลน์อย่างปลอดภัยและสร้างสรรค์ 🌐',
            ],
        },
        {
            category: 'leadership',
            reasons: [
                'เป็นผู้นำกลุ่มที่ดี กระตุ้นและประสานงานให้งานกลุ่มสำเร็จลุล่วง 👑',
                'ให้ความร่วมมือในการทำงานกลุ่มและรับผิดชอบหน้าที่ตนเองอย่างเต็มที่ 🤝',
                'ช่วยไกล่เกลี่ย ประนีประนอม และช่วยแก้ปัญหาความขัดแย้งในกลุ่มอย่างสร้างสรรค์ 🕊️',
                'กล้าแสดงออก นำเสนอความคิดเห็นที่เป็นประโยชน์และสร้างสรรค์ต่อส่วนรวม 🎤',
                'เสียสละเวลาและแรงกายเพื่อความสำเร็จของทีมและห้องเรียน 🌟',
            ],
        },
    ],
    deduct: [
        {
            category: 'discipline',
            reasons: [
                'หยอกล้อ เล่นกัน หรือไม่สำรวมขณะเข้าแถวเคารพธงชาติ 🚶',
                'มาสาย / ไม่ทันเข้าแถวเคารพธงชาติตอนเช้า ⏰',
                'เข้าห้องเรียนสาย / ไม่ทันเริ่มชั่วโมงเรียน 🚪',
                'ส่งงานไม่ตรงเวลา / ส่งงานช้ากว่ากำหนด ⏳',
                'แต่งกายผิดระเบียบ / ทรงผมไม่ถูกระเบียบ 👔',
                'ชายเสื้อหลุดออกนอกกางเกง/กระโปรง แต่งกายไม่เรียบร้อย 👔',
                'หนีเรียน / ขาดเรียนโดยไม่มีเหตุผลจำเป็น 🚫',
                'ออกนอกบริเวณโรงเรียนหรือห้องเรียนโดยไม่ได้รับอนุญาต 🚪',
                'นำของเล่น การ์ด หรือสิ่งของต้องห้ามมาเล่นหรือซื้อขายแลกเปลี่ยนในโรงเรียน 🚫',
                'ไม่เข้าแถว แซงคิว หรือไม่รักษาระเบียบในการรับบริการ 🧍',
            ],
        },
        {
            category: 'responsibility',
            reasons: [
                'ไม่ส่งการบ้าน / ไม่ทำงานตามที่ได้รับมอบหมาย 📘',
                'ส่งงานไม่ตรงเวลา / ส่งงานช้ากว่ากำหนด ⏳',
                'มัวแต่นั่งเล่น คุย หรือไม่ทำงานให้เสร็จในชั่วโมงเรียน 💤',
                'หลบเลี่ยงไม่ทำหน้าที่เวรประจำวัน / ไม่ทำความสะอาดห้องเรียน 🧹',
                'ไม่นำสมุด หนังสือ หรืออุปกรณ์การเรียนมาเรียน 🎒',
                'ละเลยหน้าที่ความรับผิดชอบในงานกลุ่ม หรือทิ้งงานให้เพื่อนทำ 👥',
                'นอนหลับหรือไม่สนใจบทเรียนในห้องเรียน 💤',
                'ลืมของ หรือไม่ดูแลสิ่งของเครื่องใช้ส่วนตัวจนสูญหาย 🎒',
            ],
        },
        {
            category: 'property',
            reasons: [
                'ไม่ปิดพัดลม ไฟ หน้าต่าง หรือแอร์ก่อนออกจากห้องเรียน 💡',
                'ไม่เก็บอุปกรณ์การเรียน หรืออุปกรณ์กีฬาเข้าที่หลังเลิกใช้งาน ⚽',
                'หยิบสิ่งของหรืออุปกรณ์ของผู้อื่นไปใช้โดยไม่ได้รับอนุญาต 🖐️',
                'ขีดเขียนโต๊ะ เก้าอี้ ประตู กำแพง หรือผนังห้องเรียน 🖍️',
                'ทำลายข้าวของ หรือทำให้ทรัพย์สินของโรงเรียนชำรุดเสียหาย 🧱',
                'เล่นอุปกรณ์กีฬา สิ่งของส่วนรวม หรือเครื่องใช้ไฟฟ้าอย่างไม่ระมัดระวัง ⚡',
                'หยิบสิ่งของหรืออุปกรณ์ส่วนรวมไปใช้แล้วไม่นำมาคืนที่เดิม 🔨',
            ],
        },
        {
            category: 'manners',
            reasons: [
                'พูดจาหยาบคาย ไม่สุภาพ ใช้คำหยาบ หรือขึ้นเสียง 🤬',
                'ส่งเสียงดังรบกวนสมาธิผู้อื่นในเวลาเรียนหรือห้องสมุด 📣',
                'ล้อเลียนปมด้อย ล้อชื่อบุพการี หรือพูดจาดูหมิ่นเพื่อน 🤐',
                'แสดงกิริยาก้าวร้าว ไม่เคารพ หรือแสดงความไม่สุภาพต่อครูและผู้ใหญ่ 🙅',
                'พูดแทรก ตะโกน หรือขัดจังหวะขณะที่คุณครูหรือเพื่อนกำลังพูด 🗣️',
                'เดินชน วิ่งชน หรือไม่กล่าวคำขอโทษเมื่อทำผิด 🙇‍♂️',
            ],
        },
        {
            category: 'kindness',
            reasons: [
                'ทะเลาะวิวาทหรือใช้กำลังทำร้ายร่างกายผู้อื่น 🥊',
                'กลั่นแกล้ง รังแก หรือแกล้งน้อง/เพื่อน (Bullying) 😢',
                'แสดงพฤติกรรมหยอกล้อที่ไม่เหมาะสมหรือสร้างความรำคาญแก่ผู้อื่น 💨',
                'กีดกันเพื่อน ไม่ยอมให้เพื่อนเข้าร่วมกลุ่มหรือกิจกรรม 🙅‍♂️',
                'แกล้งซ่อน ขว้างปา หรือทำลายสิ่งของเครื่องใช้ของเพื่อน 🎒',
                'เห็นแก่ตัว ไม่ยอมแบ่งปัน หรือไม่ให้ความร่วมมือกับเพื่อน 💔',
            ],
        },
        {
            category: 'honesty',
            reasons: [
                'ลอกการบ้าน รายงาน หรือทุจริตในการสอบ 📝',
                'พูดปด โกหก หรือให้ข้อมูลเท็จกับคุณครู 🤥',
                'ขโมยหรือหยิบสิ่งของ เงิน หรืออุปกรณ์ของผู้อื่นโดยไม่ได้รับอนุญาต 🔒',
                'ก่อความวุ่นวาย แกะ หรือทำลายบอร์ดคะแนน/ป้ายนิเทศส่วนรวม 🧱',
                'ปลอมแปลงลายเซ็นผู้ปกครองหรือครู ✍️',
                'ปกปิดความผิดของตนเอง หรือใส่ร้ายป้ายสีผู้อื่น 👤',
            ],
        },
        {
            category: 'hygiene',
            reasons: [
                'ทิ้งขยะไม่ลงถัง หรือทิ้งเศษอาหารเกลื่อนกลาด 🚯',
                'ไม่รักษาความสะอาดในการใช้ห้องน้ำ ไม่กดชักโครก/ราดน้ำ 🚽',
                'รับประทานอาหาร ขนม หรือน้ำหวานในห้องเรียนโดยไม่ได้รับอนุญาต 🍬',
                'ทำน้ำหรือเศษอาหารหกเลอะเทอะแล้วเพิกเฉยไม่ทำความสะอาด 🧽',
                'เล็บยาว ผมยาว ไม่ดูแลความสะอาดร่างกายจนส่งกลิ่นรบกวนผู้อื่น ✂️',
            ],
        },
        {
            category: 'device',
            reasons: [
                'แอบใช้โทรศัพท์มือถือ หรือแอบเล่นเกมในเวลาเรียน 📱',
                'ไม่นำโทรศัพท์มือถือมาฝากตามระเบียบของโรงเรียน 📵',
                'สวมหูฟัง ฟังเพลง หรือเล่นโซเชียลมีเดียขณะที่คุณครูกำลังสอน 🎧',
                'แอบถ่ายภาพ บันทึกเสียง หรือวิดีโอล้อเลียนผู้อื่นในโรงเรียน 📸',
                'ใช้อุปกรณ์สื่อสารเปิดดูสื่อที่ไม่เหมาะสม หรือเล่นเกมที่มีความรุนแรง 🚫',
            ],
        },
        {
            category: 'publicMind',
            reasons: [
                'เพิกเฉย ไม่ช่วยเหลือกิจกรรมส่วนรวมหรือกิจกรรมโรงเรียน 🌱',
                'ทำลายหรือเหยียบย่ำแปลงเกษตร แปลงผัก หรือต้นไม้ของโรงเรียน 🌿',
                'ทำให้พื้นที่ส่วนกลาง โรงอาหาร หรือห้องน้ำสกปรกเลอะเทอะ 🍽️',
                'ไม่ให้ความร่วมมือในการบำเพ็ญประโยชน์หรือกิจกรรมจิตอาสา 🧹',
                'ใช้ของส่วนรวมอย่างสิ้นเปลือง (เช่น กระดาษชำระ, สบู่) 🧻',
            ],
        },
        {
            category: 'leadership',
            reasons: [
                'เอาแต่ใจตนเอง ไม่รับฟังความคิดเห็นของสมาชิกในกลุ่ม 🗣️',
                'ไม่ช่วยเหลืองานกลุ่ม หรือทิ้งภาระหน้าที่ให้เพื่อนทำฝ่ายเดียว 👥',
                'ใช้อำนาจหน้าที่ในทางที่ไม่ถูกต้อง ข่มขู่ หรือสั่งเพื่อนเกินขอบเขต 👑',
                'ชักชวนเพื่อนทำกิจกรรมที่ไม่เหมาะสม หรือฝ่าฝืนกฎระเบียบ 🚫',
                'ไม่ยอมรับมติของกลุ่ม หรือสร้างความแตกแยกในการทำงานเป็นทีม 🙅',
            ],
        },
        {
            category: 'reward',
            reasons: [
                'แลกของรางวัลจากธนาคารความดี 🎁',
                'แลกอุปกรณ์การเรียน (สมุด ดินสอ ยางลบ ปากกา) ✏️',
                'แลกขนมหรือของที่ระลึก 🍬',
                'แลกสิทธิ์พิเศษในห้องเรียน (Classroom Privilege) 🎪',
                'รับของรางวัลหรือสิทธิ์ตามเงื่อนไขเรียบร้อยแล้ว 🏆',
            ],
        },
    ],
};

// ===== Interfaces =====
interface Student {
    id: string;
    student_code: string | null;
    name: string;
    class: string;
    room: string | null;
    class_number: number | null;
    gender: string | null;
    photo_url: string | null;
}

interface ConductRecord {
    id: string;
    student_id: string;
    type: 'add' | 'deduct';
    score: number;
    category: string;
    reason: string;
    recorded_by: string | null;
    academic_year: string;
    semester: string;
    created_at: string;
    reward_claim_id?: string | null;
    students?: {
        name: string;
        class: string;
        room?: string | null;
        class_number?: number | null;
        student_code?: string | null;
        photo_url?: string | null;
    } | null;
}

interface TermTabProps {
    activeTerm: ActiveTerm | null | undefined;
    isTermPending: boolean;
}

function useTermFilterState(activeTerm: ActiveTerm | null | undefined, isTermPending: boolean) {
    const [semester, setSemesterState] = useState<string>(() => (!isTermPending ? (activeTerm?.sem || '2') : ''));
    const [academicYear, setAcademicYearState] = useState<string>(() => (!isTermPending ? (activeTerm?.year || currentYear) : currentYear));
    const hasEditedSemesterRef = useRef(false);
    const hasEditedYearRef = useRef(false);

    useEffect(() => {
        if (isTermPending) return;
        if (!hasEditedSemesterRef.current) {
            setSemesterState(activeTerm?.sem || '2');
        }
        if (!hasEditedYearRef.current) {
            setAcademicYearState(activeTerm?.year || currentYear);
        }
    }, [activeTerm, isTermPending]);

    const setSemester = useCallback((value: string) => {
        hasEditedSemesterRef.current = true;
        setSemesterState(value);
    }, []);

    const setAcademicYear = useCallback((value: string) => {
        hasEditedYearRef.current = true;
        setAcademicYearState(value);
    }, []);

    return { semester, setSemester, academicYear, setAcademicYear };
}

// ===== Main Component =====
export const ConductManagement = () => {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('record');
    const [refreshKey, setRefreshKey] = useState(0);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const { data: activeTerm, isPending: isTermPending } = useQuery({
        queryKey: ['active-term'],
        queryFn: async () => {
            try {
                return await termService.getActive();
            } catch {
                return null;
            }
        },
        staleTime: 5 * 60 * 1000,
    });

    const triggerRefresh = useCallback(() => {
        setRefreshKey(k => k + 1);
        queryClient.invalidateQueries({ queryKey: ['conduct-scores'] });
        queryClient.invalidateQueries({ queryKey: ['conduct-records'] });
        queryClient.invalidateQueries({ queryKey: ['top-heroes'] });
        queryClient.invalidateQueries({ queryKey: ['public-top-heroes'] });
        queryClient.invalidateQueries({ queryKey: ['hall-of-fame-heroes'] });
        queryClient.invalidateQueries({ queryKey: ['public-hero-profile'] });
        queryClient.invalidateQueries({ queryKey: ['public-student-accumulated-score'] });
        queryClient.invalidateQueries({ queryKey: ['waste-bank'] });
        queryClient.invalidateQueries({ queryKey: ['parent-waste-balance'] });
        queryClient.invalidateQueries({ queryKey: ['student-three-banks'] });
    }, [queryClient]);

    useEffect(() => {
        return () => {
            stopConductChime();
            stopThaiSpeech();
        };
    }, []);

    const handleTabChange = (val: string) => {
        stopConductChime();
        stopThaiSpeech();
        setActiveTab(val);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-bank-virtue-soft text-bank-virtue border border-bank-virtue-border flex items-center justify-center shrink-0">
                        <Star className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-foreground leading-tight">ระบบธนาคารความดี</h2>
                        <p className="text-xs text-muted-foreground">บันทึกความดี คะแนนสะสมเกียรติยศ และคูปองสิทธิ์พิเศษในห้องเรียน</p>
                    </div>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        setSoundEnabled(prev => {
                            if (prev) {
                                stopConductChime();
                                stopThaiSpeech();
                            }
                            return !prev;
                        });
                    }}
                    className={cn('gap-1.5 text-xs', !soundEnabled && 'text-muted-foreground')}
                >
                    {soundEnabled ? <Volume2 className="w-4 h-4 text-bank-virtue" /> : <VolumeX className="w-4 h-4" />}
                    {soundEnabled ? 'เสียงประกาศ: เปิด' : 'เสียงประกาศ: ปิด'}
                </Button>
            </div>

            <Tabs value={activeTab} onValueChange={handleTabChange}>
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto gap-1 p-1 bg-muted border border-border">
                    <TabsTrigger value="record" className="gap-1 text-xs sm:text-sm px-2 py-2 data-[state=active]:bg-bank-virtue data-[state=active]:text-bank-virtue-foreground">
                        <Plus className="w-3.5 h-3.5 flex-shrink-0" /> ทีละคน
                    </TabsTrigger>
                    <TabsTrigger value="bulk" className="gap-1 text-xs sm:text-sm px-2 py-2 data-[state=active]:bg-bank-virtue data-[state=active]:text-bank-virtue-foreground">
                        <Users className="w-3.5 h-3.5 flex-shrink-0" /> หลายคน
                    </TabsTrigger>
                    <TabsTrigger value="leaderboard" className="gap-1 text-xs sm:text-sm px-2 py-2 data-[state=active]:bg-bank-virtue data-[state=active]:text-bank-virtue-foreground">
                        <Trophy className="w-3.5 h-3.5 flex-shrink-0" /> อันดับ
                    </TabsTrigger>
                    <TabsTrigger value="history" className="gap-1 text-xs sm:text-sm px-2 py-2 data-[state=active]:bg-bank-virtue data-[state=active]:text-bank-virtue-foreground">
                        <History className="w-3.5 h-3.5 flex-shrink-0" /> ประวัติ
                    </TabsTrigger>
                    <TabsTrigger value="privileges" className="col-span-2 sm:col-span-1 gap-1 text-xs sm:text-sm px-2 py-2 data-[state=active]:bg-bank-virtue data-[state=active]:text-bank-virtue-foreground">
                        <Ticket className="w-3.5 h-3.5 flex-shrink-0" /> คูปองห้องเรียน
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="record"><RecordTab toast={toast} triggerRefresh={triggerRefresh} refreshKey={refreshKey} soundEnabled={soundEnabled} activeTerm={activeTerm} isTermPending={isTermPending} /></TabsContent>
                <TabsContent value="bulk"><BulkRecordTab toast={toast} triggerRefresh={triggerRefresh} refreshKey={refreshKey} soundEnabled={soundEnabled} activeTerm={activeTerm} isTermPending={isTermPending} /></TabsContent>
                <TabsContent value="leaderboard"><LeaderboardTab refreshKey={refreshKey} activeTerm={activeTerm} isTermPending={isTermPending} /></TabsContent>
                <TabsContent value="history"><HistoryTab toast={toast} triggerRefresh={triggerRefresh} refreshKey={refreshKey} activeTerm={activeTerm} isTermPending={isTermPending} /></TabsContent>
                <TabsContent value="privileges"><ClassroomPrivilegeManager /></TabsContent>
            </Tabs>
        </div>
    );
};

// ===== Tab 1: บันทึกคะแนน =====
function RecordTab({ toast, triggerRefresh, refreshKey, soundEnabled, activeTerm, isTermPending }: { 
    toast: ReturnType<typeof useToast>['toast'];
    triggerRefresh: () => void;
    refreshKey: number;
    soundEnabled: boolean;
} & TermTabProps) {
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [students, setStudents] = useState<Student[]>([]);
    const [studentAccumulatedMap, setStudentAccumulatedMap] = useState<Record<string, { total: number; available: number }>>({});
    const [type, setType] = useState<'add' | 'deduct'>('add');
    const [category, setCategory] = useState('publicMind');
    const [reason, setReason] = useState('');
    const [score, setScore] = useState('1');
    const [recorder, setRecorder] = useState<RecorderValue>(EMPTY_RECORDER);
    const { semester, setSemester, academicYear, setAcademicYear } = useTermFilterState(activeTerm, isTermPending);
    const [isSaving, setIsSaving] = useState(false);
    const [scannerOpen, setScannerOpen] = useState(false);
    const [pointsConfirmation, setPointsConfirmation] = useState<PointsConfirmation | null>(null);
    const [speechComplete, setSpeechComplete] = useState(false);
    const speechRequestRef = useRef(0);
    const pendingScannedStudentIdRef = useRef<string | null>(null);
    const saveLockRef = useRef(false);
    const closePointsConfirmation = useCallback(() => {
        speechRequestRef.current += 1;
        stopConductChime();
        stopThaiSpeech();
        setPointsConfirmation(null);
    }, []);

    useEffect(() => {
        return () => {
            stopConductChime();
            stopThaiSpeech();
        };
    }, []);

    // โหลดรายชื่อนักเรียนเมื่อเปลี่ยนห้องเรียน (รักษา selectedStudentId ถ้ามาจากการสแกน QR)
    useEffect(() => {
        const hasPendingScan = Boolean(pendingScannedStudentIdRef.current);
        setStudents([]);
        if (!hasPendingScan) {
            setSelectedStudentId('');
        }
        setStudentAccumulatedMap({});
        if (!selectedClass) {
            pendingScannedStudentIdRef.current = null;
            return;
        }

        let active = true;
        studentsService.getByClass(selectedClass).then(({ data }) => {
            if (!active) return;
            const loaded = (data || []) as Student[];
            setStudents(loaded);
            if (pendingScannedStudentIdRef.current) {
                const targetId = pendingScannedStudentIdRef.current;
                pendingScannedStudentIdRef.current = null;
                setSelectedStudentId(loaded.some(s => s.id === targetId) ? targetId : '');
            }
        });

        return () => {
            active = false;
        };
    }, [selectedClass]);

    const handleQRScanned = useCallback(async (studentId: string) => {
        setScannerOpen(false);
        const { data, error } = await studentsService.getById(studentId);
        if (error || !data) {
            toast({
                variant: 'destructive',
                title: 'ไม่พบนักเรียน',
                description: 'QR ไม่ถูกต้องหรือนักเรียนถูกลบ',
            });
            return;
        }

        if (data.class === selectedClass) {
            if (students.some(s => s.id === data.id)) {
                pendingScannedStudentIdRef.current = null;
                setSelectedStudentId(data.id);
            } else {
                pendingScannedStudentIdRef.current = data.id;
                const { data: classmates } = await studentsService.getByClass(data.class);
                const loaded = (classmates || []) as Student[];
                setStudents(loaded);
                pendingScannedStudentIdRef.current = null;
                if (loaded.some(s => s.id === data.id)) {
                    setSelectedStudentId(data.id);
                }
            }
        } else {
            pendingScannedStudentIdRef.current = data.id;
            setSelectedStudentId(data.id);
            setSelectedClass(data.class);
        }

        toast({
            title: `เลือก: ${data.name} (${data.class})`,
        });
    }, [selectedClass, students, toast]);

    // Pre-fetch คะแนนสะสมล่วงหน้าสำหรับนักเรียนทุกคนในห้องเมื่อได้รายชื่อหรือเปลี่ยนปีการศึกษา
    useEffect(() => {
        setStudentAccumulatedMap({});
        if (isTermPending || students.length === 0) return;
        let active = true;
        const ids = students.map(s => s.id);
        conductService.getAccumulatedScoresForStudents(ids, academicYear).then(scoresMap => {
            if (active) {
                setStudentAccumulatedMap(prev => ({ ...scoresMap, ...prev }));
            }
        }).catch(() => {});

        return () => {
            active = false;
        };
    }, [students, academicYear, refreshKey, isTermPending]);

    // ดึงคะแนนสะสมเจาะจงรายนักเรียนที่เลือกเพื่อความแม่นยำสูงสุด
    useEffect(() => {
        if (isTermPending || !selectedStudentId) return;
        let active = true;
        conductService.getAccumulatedScore(selectedStudentId, academicYear).then(accScore => {
            if (active) {
                setStudentAccumulatedMap(prev => ({ ...prev, [selectedStudentId]: accScore }));
            }
        }).catch(() => {});

        return () => {
            active = false;
        };
    }, [selectedStudentId, academicYear, refreshKey, isTermPending]);

    const parsedScore = Math.max(1, Math.min(100, parseInt(score, 10) || 1));
    const activeCategory = category || (type === 'add' ? 'publicMind' : 'discipline');
    const presets = PRESET_REASONS[type];
    const categoryPreset = presets.find(p => p.category === activeCategory);

    const handleSave = async () => {
        if (saveLockRef.current || isSaving) return;
        if (!selectedStudentId || !reason.trim()) {
            toast({ variant: 'destructive', title: 'กรุณาเลือกนักเรียนและกรอกเหตุผล' });
            return;
        }
        if (!recorder.name || (!recorder.staffId && !recorder.administratorId)) {
            toast({ variant: 'destructive', title: 'กรุณาเลือกผู้บันทึก', description: 'เลือกครูหรือผู้บริหารก่อนบันทึกคะแนนความดี' });
            return;
        }
        const studentExists = students.some(s => s.id === selectedStudentId);
        if (!studentExists) {
            toast({ variant: 'destructive', title: 'นักเรียนที่เลือกไม่อยู่ในชั้นเรียนปัจจุบัน' });
            return;
        }
        const student = students.find(s => s.id === selectedStudentId);
        if (!student) return;

        // ล็อกสถานะบันทึกทันทีเพื่อป้องกัน double-submit
        saveLockRef.current = true;
        setIsSaving(true);

        try {
            // หยุดเสียงสังเคราะห์หรือเสียงพูดก่อนหน้าทันทีเพื่อให้ตอบสนองใน 0 วินาที
            stopConductChime();
            stopThaiSpeech();

            // R1: ส่งเสียงเอฟเฟกต์ Chime สังเคราะห์ทันทีในเสี้ยววินาที (Zero Latency) เมื่อเปิดเสียง
            if (soundEnabled) {
                playConductChime(type);
            }

            // R2: คำนวณคะแนนสะสมล่วงหน้า (Optimistic Calculation) แยกเกียรติยศ vs พร้อมแลกให้ตรงสูตร DB
            const isAdd = type === 'add';
            const isRewardDeduct = !isAdd && activeCategory === 'reward';
            const rawBefore = studentAccumulatedMap[selectedStudentId]?.total ?? 0;
            const availBefore = studentAccumulatedMap[selectedStudentId]?.available ?? 0;
            const accumulatedPoints = isRewardDeduct
                ? rawBefore
                : Math.max(0, rawBefore + (isAdd ? parsedScore : -parsedScore));
            const availablePoints = Math.max(0, availBefore + (isAdd ? parsedScore : -parsedScore));

            // อัปเดตแคชคะแนนสะสมทันที
            setStudentAccumulatedMap(prev => ({ 
                ...prev, 
                [selectedStudentId]: { total: accumulatedPoints, available: availablePoints } 
            }));

            // เปิดหน้าต่างยืนยันคะแนนทันที
            setPointsConfirmation({
                studentName: student.name,
                photoUrl: student.photo_url,
                latestPoints: parsedScore,
                accumulatedPoints: isRewardDeduct ? availablePoints : accumulatedPoints,
                latestSign: isAdd ? '+' : '-',
            });

            // R2: เริ่มเล่นเสียงพูดสรุปภาษาไทยทันทีแบบต่อเนื่องไม่สะดุด (เฉพาะเมื่อเปิดเสียง)
            const speechRequest = ++speechRequestRef.current;
            if (soundEnabled) {
                setSpeechComplete(false);
                const speechSummary = formatConductRecordSpeech(
                    type,
                    student.name,
                    parsedScore,
                    accumulatedPoints,
                    availablePoints,
                );

                // Safety watchdog timer คำนวณตามความยาวประโยค ป้องกันการตัดจบก่อนพูดจบ
                const safetyDuration = Math.max(7000, Math.ceil(speechSummary.length * 120));
                const safetyTimer = window.setTimeout(() => {
                    if (speechRequest === speechRequestRef.current) setSpeechComplete(true);
                }, safetyDuration);

                void speakThai(speechSummary).then(({ spoken }) => {
                    window.clearTimeout(safetyTimer);
                    if (speechRequest !== speechRequestRef.current) return;
                    if (spoken) setSpeechComplete(true);
                    else window.setTimeout(() => {
                        if (speechRequest === speechRequestRef.current) setSpeechComplete(true);
                    }, 1000);
                }).catch(() => {
                    window.clearTimeout(safetyTimer);
                    if (speechRequest === speechRequestRef.current) setSpeechComplete(true);
                });
            } else {
                setSpeechComplete(true);
            }

            // ดำเนินการบันทึกลงฐานข้อมูลในเบื้องหลัง
            try {
                const insertRes = await conductService.insert({
                    student_id: selectedStudentId,
                    type,
                    score: parsedScore,
                    category: activeCategory,
                    reason: reason.trim(),
                    recorded_by: recorder.name || null,
                    recorded_by_staff_id: recorder.staffId,
                    recorded_by_administrator_id: recorder.administratorId,
                    academic_year: academicYear,
                    semester: semester || activeTerm?.sem || '2',
                });

                if (insertRes.error) {
                    throw insertRes.error;
                }
            } catch (err: unknown) {
                // คืนค่าเดิมเมื่อบันทึกไม่สำเร็จ พร้อมหยุดเสียงและปิดหน้าต่าง
                setStudentAccumulatedMap(prev => ({ 
                    ...prev, 
                    [selectedStudentId]: { total: rawBefore, available: availBefore } 
                }));
                stopConductChime();
                stopThaiSpeech();
                setPointsConfirmation(null);
                const message = err instanceof Error ? err.message : (err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : 'เกิดข้อผิดพลาดในการเชื่อมต่อเครือข่าย');
                toast({ variant: 'destructive', title: 'บันทึกไม่สำเร็จ', description: message });
                return;
            }

            toast({
                title: type === 'add' ? '+ บวกคะแนนสำเร็จ' : '- หักคะแนนสำเร็จ',
                description: `${student.name} ${type === 'add' ? '+' : '-'}${parsedScore} คะแนน · ${reason}`,
            });

            setReason('');
            setScore('1');

            // Reconcile กับยอดสะสมจริงจากฐานข้อมูล
            conductService.getAccumulatedScore(selectedStudentId, academicYear).then(accScore => {
                setStudentAccumulatedMap(prev => ({ ...prev, [selectedStudentId]: accScore }));
            }).catch(() => {});

            triggerRefresh();
        } finally {
            saveLockRef.current = false;
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-4 pt-4">
            <div className="grid md:grid-cols-2 gap-4">
                {/* เลือกนักเรียน */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
                        <CardTitle className="text-base">เลือกนักเรียน</CardTitle>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setScannerOpen(true)}
                            disabled={isSaving}
                            className={cn('gap-1.5 shrink-0')}
                        >
                            <QrCode className="w-4 h-4" />
                            สแกน QR
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="space-y-1">
                            <Label>ชั้น/ห้อง</Label>
                            <Select value={selectedClass || undefined} onValueChange={v => { pendingScannedStudentIdRef.current = null; setSelectedClass(v); setSelectedStudentId(''); }} disabled={isSaving}>
                                <SelectTrigger><SelectValue placeholder="เลือกชั้น" /></SelectTrigger>
                                <SelectContent>{CLASS_OPTIONS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label>นักเรียน</Label>
                            <Select value={selectedStudentId || undefined} onValueChange={setSelectedStudentId} disabled={isSaving || students.length === 0}>
                                <SelectTrigger><SelectValue placeholder={students.length === 0 ? 'เลือกชั้นก่อน' : 'เลือกนักเรียน'} /></SelectTrigger>
                                <SelectContent>
                                    {students.map(s => (
                                        <SelectItem key={s.id} value={s.id}>
                                            <div className="flex items-center gap-2">
                                                <PersonAvatar name={s.name} photoUrl={s.photo_url} size="xs" />
                                                <span>
                                                    {s.name}
                                                    {s.class_number ? ` (เลขที่ ${s.class_number})` : ''}
                                                </span>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {selectedStudentId && studentAccumulatedMap[selectedStudentId] && (
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-2.5 py-2 rounded-lg bg-bank-virtue-soft border border-bank-virtue-border text-bank-virtue-ink mt-1">
                                    <span className="font-medium">ปีการศึกษา {academicYear}:</span>
                                    <span className="font-semibold flex items-center gap-2 tabular-nums">
                                        <span className="font-bold text-bank-virtue-ink">เกียรติยศ {studentAccumulatedMap[selectedStudentId].total}</span>
                                        <span className="text-muted-foreground">·</span>
                                        <span className="font-bold text-primary">พร้อมแลก {studentAccumulatedMap[selectedStudentId].available}</span>
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label>ภาคเรียน</Label>
                                <Select value={semester || undefined} onValueChange={setSemester} disabled={isSaving || isTermPending}>
                                    <SelectTrigger><SelectValue placeholder="ภาคเรียน" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1">ภาคเรียน 1</SelectItem>
                                        <SelectItem value="2">ภาคเรียน 2</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label>ปีการศึกษา</Label>
                                <Input value={academicYear} onChange={e => setAcademicYear(e.target.value)} disabled={isSaving} />
                            </div>
                        </div>
                        <RecorderSelect label="ผู้บันทึก (ครู/ผอ.)" value={recorder} onChange={setRecorder} lockForNonAdmin required />
                    </CardContent>
                </Card>

                {/* บันทึกคะแนน */}
                <Card>
                    <CardHeader><CardTitle className="text-base">รายละเอียดคะแนน</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                        {/* ประเภท: บวก/หัก */}
                        <div className="grid grid-cols-2 gap-2">
                            <Button
                                type="button"
                                variant={type === 'add' ? 'default' : 'outline'}
                                className={`gap-1 ${type === 'add' ? 'bg-green-600 hover:bg-green-700' : ''}`}
                                onClick={() => { setType('add'); setCategory('publicMind'); setReason(''); }}
                                disabled={isSaving}
                            >
                                <Plus className="w-4 h-4" /> บวกคะแนน
                            </Button>
                            <Button
                                type="button"
                                variant={type === 'deduct' ? 'default' : 'outline'}
                                className={`gap-1 ${type === 'deduct' ? 'bg-red-600 hover:bg-red-700' : ''}`}
                                onClick={() => { setType('deduct'); setCategory('discipline'); setReason(''); }}
                                disabled={isSaving}
                            >
                                <Minus className="w-4 h-4" /> หักคะแนน
                            </Button>
                        </div>

                        {/* หมวดหมู่ */}
                        <div className="space-y-1">
                            <Label>หมวดหมู่</Label>
                            <div className="flex flex-wrap gap-1">
                                {presets.map(p => {
                                    const isSelected = activeCategory === p.category;
                                    const meta = getCategoryMeta(p.category);
                                    return (
                                        <Badge
                                            key={p.category}
                                            variant="outline"
                                            className={cn(
                                                "cursor-pointer transition-colors py-1 px-2.5",
                                                isSelected 
                                                    ? meta.color 
                                                    : 'border-muted-foreground/20 text-muted-foreground hover:bg-muted',
                                                isSaving && "opacity-50 pointer-events-none"
                                            )}
                                            onClick={() => !isSaving && setCategory(p.category)}
                                        >
                                            {meta.label}
                                        </Badge>
                                    );
                                })}
                            </div>
                        </div>

                        {/* เหตุผลสำเร็จรูป */}
                        {categoryPreset && (
                            <div className="space-y-1">
                                <Label className="text-xs text-muted-foreground">เหตุผลสำเร็จรูป — กดเพื่อเลือก</Label>
                                <div className="flex flex-wrap gap-1">
                                    {categoryPreset.reasons.map(r => (
                                        <Badge
                                            key={r}
                                            variant={reason === r ? 'default' : 'secondary'}
                                            className={cn(
                                                "cursor-pointer text-xs",
                                                isSaving && "opacity-50 pointer-events-none"
                                            )}
                                            onClick={() => !isSaving && setReason(r)}
                                        >
                                            {r}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* เหตุผล (กรอกเอง) */}
                        <div className="space-y-1">
                            <Label>เหตุผล *</Label>
                            <Textarea
                                placeholder="ระบุเหตุผล..."
                                rows={2}
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                disabled={isSaving}
                            />
                        </div>

                        {/* จำนวนคะแนน */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>จำนวนคะแนน</Label>
                                <span className="text-xs text-muted-foreground">คะแนนด่วน:</span>
                            </div>

                            {/* Quick score buttons [1, 2, 5, 10] */}
                            <div className="grid grid-cols-4 gap-1.5">
                                {QUICK_SCORES.map(q => {
                                    const isSelected = parsedScore === q && score.trim() === String(q);
                                    return (
                                        <Button
                                            key={q}
                                            type="button"
                                            variant={isSelected ? 'default' : 'outline'}
                                            size="sm"
                                            className={cn(
                                                "h-9 font-bold transition-all text-xs sm:text-sm",
                                                isSelected
                                                    ? (type === 'add'
                                                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600 shadow-sm'
                                                        : 'bg-red-600 hover:bg-red-700 text-white border-red-600 shadow-sm')
                                                    : 'hover:bg-muted text-foreground'
                                            )}
                                            onClick={() => setScore(String(q))}
                                            disabled={isSaving}
                                        >
                                            {type === 'add' ? `+${q}` : `-${q}`}
                                        </Button>
                                    );
                                })}
                            </div>

                            {/* Manual +/- and input */}
                            <div className="flex items-center gap-2 pt-0.5">
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    size="icon" 
                                    className="h-10 w-10 flex-shrink-0"
                                    onClick={() => setScore(s => {
                                        const cur = parseInt(s, 10);
                                        if (isNaN(cur) || cur <= 1) return '1';
                                        if (cur > 100) return '100';
                                        return String(cur - 1);
                                    })}
                                    disabled={isSaving}
                                >
                                    <Minus className="w-4 h-4" />
                                </Button>
                                <Input 
                                    type="number" 
                                    min={1} 
                                    max={100} 
                                    className="w-20 text-center font-bold text-base h-10" 
                                    value={score} 
                                    onChange={e => setScore(e.target.value)}
                                    onBlur={() => {
                                        const val = parseInt(score, 10);
                                        if (isNaN(val) || val < 1) setScore('1');
                                        else if (val > 100) setScore('100');
                                        else setScore(String(val));
                                    }}
                                    disabled={isSaving}
                                />
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    size="icon" 
                                    className="h-10 w-10 flex-shrink-0"
                                    onClick={() => setScore(s => {
                                        const cur = parseInt(s, 10);
                                        if (isNaN(cur) || cur < 1) return '1';
                                        if (cur >= 100) return '100';
                                        return String(cur + 1);
                                    })}
                                    disabled={isSaving}
                                >
                                    <Plus className="w-4 h-4" />
                                </Button>
                                <span className="text-sm text-muted-foreground ml-1">คะแนน (1–100)</span>
                            </div>
                        </div>

                        <Button
                            className={`w-full gap-1 mt-2 ${type === 'add' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                            onClick={handleSave}
                            disabled={isSaving || !selectedStudentId}
                        >
                            {type === 'add' ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                            {isSaving ? 'กำลังบันทึก...' : `${type === 'add' ? 'บวก' : 'หัก'} ${parsedScore} คะแนน`}
                        </Button>
                    </CardContent>
                </Card>
            </div>
            <PointsConfirmationDialog
                confirmation={pointsConfirmation}
                title={`${pointsConfirmation?.latestSign === '-' ? 'หัก' : 'เพิ่ม'}คะแนนความดีสำเร็จ`}
                latestLabel="คะแนนความดีล่าสุด"
                accumulatedLabel={activeCategory === 'reward' && type === 'deduct' ? 'คะแนนพร้อมแลกคงเหลือ' : 'คะแนนสะสมเกียรติยศ'}
                speechComplete={speechComplete}
                onClose={closePointsConfirmation}
            />
            <StudentQRScanner
                open={scannerOpen}
                onClose={() => setScannerOpen(false)}
                onScanned={handleQRScanned}
            />
        </div>
    );
}

// ===== Tab 2: อันดับธนาคารความดี =====
function LeaderboardTab({ refreshKey, activeTerm, isTermPending }: { refreshKey: number } & TermTabProps) {
    const [filterClass, setFilterClass] = useState('');
    const {
        semester: filterSemester,
        setSemester: setFilterSemester,
        academicYear: filterYear,
        setAcademicYear: setFilterYear,
    } = useTermFilterState(activeTerm, isTermPending);
    const [records, setRecords] = useState<ConductRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Modal state for Certificate & Passport
    const [certModalOpen, setCertModalOpen] = useState(false);
    const [passportModalOpen, setPassportModalOpen] = useState(false);
    const [selectedStudentForModal, setSelectedStudentForModal] = useState<string | null>(null);

    useEffect(() => {
        if (isTermPending || !filterSemester) return;
        let active = true;
        const load = async () => {
            setIsLoading(true);
            const { data } = await conductService.getAll(filterSemester, filterYear);
            if (!active) return;
            setRecords((data || []) as ConductRecord[]);
            setIsLoading(false);
        };
        load();
        return () => {
            active = false;
        };
    }, [filterSemester, filterYear, refreshKey, isTermPending]);

    // รวมคะแนนรายนักเรียน (แยกคะแนนสะสมเกียรติยศ กับคะแนนคงเหลือสำหรับแลก)
    const leaderboard = useMemo(() => {
        const map: Record<string, { 
            studentId: string; 
            name: string; 
            class: string;
            room: string | null;
            classNumber: number | null;
            studentCode: string | null;
            photoUrl: string | null; 
            total: number; 
            added: number; 
            deducted: number;
            rewardSpent: number;
            available: number;
        }> = {};
        records.forEach(r => {
            if (!r.students) return;
            if (filterClass && r.students.class !== filterClass) return;
            if (!map[r.student_id]) {
                map[r.student_id] = { 
                    studentId: r.student_id, 
                    name: r.students.name, 
                    class: r.students.class,
                    room: r.students.room ?? null,
                    classNumber: r.students.class_number ?? null,
                    studentCode: r.students.student_code ?? null,
                    photoUrl: r.students.photo_url ?? null, 
                    total: 0, 
                    added: 0, 
                    deducted: 0,
                    rewardSpent: 0,
                    available: 0 
                };
            }
            const isReward = isRewardDeductionRecord(r);
            if (r.type === 'add') { 
                map[r.student_id].total += r.score; 
                map[r.student_id].added += r.score; 
            } else if (isReward) {
                map[r.student_id].rewardSpent += r.score;
            } else { 
                map[r.student_id].total -= r.score; 
                map[r.student_id].deducted += r.score; 
            }
        });
        Object.values(map).forEach(m => {
            const netHonor = Math.max(0, m.total);
            m.available = Math.max(0, netHonor - m.rewardSpent);
        });
        return Object.values(map).sort((a, b) => {
            const aHonor = Math.max(0, a.total);
            const bHonor = Math.max(0, b.total);
            if (bHonor !== aHonor) return bHonor - aHonor;
            if (b.added !== a.added) return b.added - a.added;
            return a.name.localeCompare(b.name, 'th');
        });
    }, [records, filterClass]);

    const certStudents = useMemo(() => {
        return leaderboard.map(s => ({
            id: s.studentId,
            name: s.name,
            class: s.class,
            room: s.room,
            class_number: s.classNumber,
            student_code: s.studentCode,
            photo_url: s.photoUrl,
            totalScore: Math.max(0, s.total),
        }));
    }, [leaderboard]);

    return (
        <div className="space-y-4 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    <Select value={filterClass || ALL} onValueChange={v => setFilterClass(v === ALL ? '' : v)}>
                        <SelectTrigger className="w-36"><SelectValue placeholder="ทุกชั้น" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>ทุกชั้น</SelectItem>
                            {CLASS_OPTIONS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={filterSemester || undefined} onValueChange={setFilterSemester} disabled={isTermPending}>
                        <SelectTrigger className="w-36"><SelectValue placeholder="ภาคเรียน" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="1">ภาคเรียน 1</SelectItem>
                            <SelectItem value="2">ภาคเรียน 2</SelectItem>
                        </SelectContent>
                    </Select>
                    <Input className="w-28" value={filterYear} onChange={e => setFilterYear(e.target.value)} placeholder={currentYear} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            setSelectedStudentForModal(null);
                            setCertModalOpen(true);
                        }}
                        disabled={leaderboard.length === 0}
                        className="text-xs font-bold border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 gap-1.5"
                    >
                        <Award className="w-3.5 h-3.5 text-amber-600" />
                        พิมพ์เกียรติบัตร 🎓
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            setSelectedStudentForModal(null);
                            setPassportModalOpen(true);
                        }}
                        disabled={leaderboard.length === 0}
                        className="text-xs font-bold border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 gap-1.5"
                    >
                        <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                        พาสปอร์ตความดี 📘
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-yellow-500" />
                        อันดับธนาคารความดี ({leaderboard.length} คน)
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <TableSkeleton rows={6} cols={4} className="py-4" />
                    ) : leaderboard.length === 0 ? (
                        <p className="text-center py-8 text-muted-foreground">ยังไม่มีข้อมูลธนาคารความดี</p>
                    ) : (
                        <div className="space-y-2">
                            {leaderboard.map((s, idx) => (
                                <div
                                    key={s.studentId}
                                    className={cn(
                                        'flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 rounded-lg border border-border bg-card',
                                        idx === 0 && 'bg-bank-virtue-soft border-bank-virtue-border',
                                        idx === 1 && 'bg-muted/50',
                                        idx === 2 && 'bg-amber-50/70 border-amber-200',
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
                                            idx === 0
                                                ? 'bg-bank-virtue text-bank-virtue-foreground'
                                                : idx === 1
                                                    ? 'bg-foreground/75 text-background'
                                                    : idx === 2
                                                        ? 'bg-amber-600 text-primary-foreground'
                                                        : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {idx + 1}
                                    </div>
                                    <PersonAvatar name={s.name} photoUrl={s.photoUrl} size="md" />
                                    <div className="flex-1 min-w-[140px]">
                                        <p className="font-semibold text-foreground truncate">{s.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {s.class}
                                            {s.room ? `/${s.room}` : ''}
                                        </p>
                                    </div>
                                    <div className="text-right flex-shrink-0 tabular-nums">
                                        <p className="text-sm sm:text-base font-bold text-bank-virtue-ink">
                                            +{Math.max(0, s.total)} เกียรติยศ
                                        </p>
                                        {s.total < 0 && (
                                            <p className="text-xs text-destructive font-medium">
                                                (ปรับปรุงพฤติกรรม {s.total})
                                            </p>
                                        )}
                                        <div className="text-xs text-muted-foreground flex items-center justify-end gap-1 flex-wrap">
                                            <span className="text-primary font-semibold">พร้อมแลก {s.available}</span>
                                            {s.rewardSpent > 0 && (
                                                <span className="text-muted-foreground">(ใช้แล้ว {s.rewardSpent})</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Action Buttons for Single Student Print */}
                                    <div className="flex items-center gap-1 pl-2 border-l border-border">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-amber-700 hover:text-amber-900 hover:bg-amber-100"
                                            title="พิมพ์เกียรติบัตรเฉพาะคนนี้"
                                            aria-label={`พิมพ์เกียรติบัตรของ ${s.name}`}
                                            onClick={() => {
                                                setSelectedStudentForModal(s.studentId);
                                                setCertModalOpen(true);
                                            }}
                                        >
                                            <Award className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-bank-virtue hover:text-bank-virtue-ink hover:bg-bank-virtue-soft"
                                            title="พิมพ์พาสปอร์ตความดีเฉพาะคนนี้"
                                            aria-label={`พิมพ์พาสปอร์ตความดีของ ${s.name}`}
                                            onClick={() => {
                                                setSelectedStudentForModal(s.studentId);
                                                setPassportModalOpen(true);
                                            }}
                                        >
                                            <BookOpen className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Modal Dialogs */}
            <VirtueCertificateModal
                open={certModalOpen}
                onOpenChange={setCertModalOpen}
                students={certStudents}
                initialStudentId={selectedStudentForModal}
                currentClass={filterClass}
            />

            <VirtuePassportModal
                open={passportModalOpen}
                onOpenChange={setPassportModalOpen}
                students={certStudents}
                initialStudentId={selectedStudentForModal}
                academicYear={filterYear}
                semester={filterSemester || undefined}
            />
        </div>
    );
}

// ===== Tab 3: ประวัติคะแนน =====
function HistoryTab({ toast, triggerRefresh, refreshKey, activeTerm, isTermPending }: { 
    toast: ReturnType<typeof useToast>['toast'];
    triggerRefresh: () => void;
    refreshKey: number;
} & TermTabProps) {
    const { isAdmin } = useAuth();
    const [filterClass, setFilterClass] = useState('');
    const [filterType, setFilterType] = useState('');
    const {
        semester: filterSemester,
        setSemester: setFilterSemester,
        academicYear: filterYear,
        setAcademicYear: setFilterYear,
    } = useTermFilterState(activeTerm, isTermPending);
    const [searchName, setSearchName] = useState('');
    const [records, setRecords] = useState<ConductRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    const load = useCallback(async () => {
        if (isTermPending || !filterSemester) return;
        setIsLoading(true);
        let q = conductService.getAll(filterSemester, filterYear);
        if (filterType === 'add') {
            q = q.eq('type', 'add');
        } else if (filterType === 'deduct') {
            q = q.eq('type', 'deduct').neq('category', 'reward').is('reward_claim_id', null);
        } else if (filterType === 'reward') {
            q = q.or('category.eq.reward,reward_claim_id.not.is.null');
        }
        const { data } = await q;
        setRecords((data || []) as ConductRecord[]);
        setIsLoading(false);
    }, [filterSemester, filterYear, filterType, isTermPending]);

    useEffect(() => { load(); }, [load, refreshKey]);

    const filteredRecords = useMemo(() => {
        let result = records;
        if (filterClass) result = result.filter(r => r.students?.class === filterClass);
        if (searchName) {
            const normSearch = searchName.toLowerCase().trim();
            result = result.filter(r => (r.students?.name || '').toLowerCase().includes(normSearch));
        }
        return result;
    }, [records, filterClass, searchName]);

    const handleDelete = async () => {
        if (!deleteId) return;
        const { error } = await conductService.delete(deleteId);
        if (error) toast({ variant: 'destructive', title: 'ลบไม่สำเร็จ' });
        else { 
            toast({ title: 'ลบรายการสำเร็จ' }); 
            load(); 
            triggerRefresh();
        }
        setDeleteId(null);
    };

    return (
        <div className="space-y-4 pt-4">
            <div className="flex flex-wrap gap-3">
                <Select value={filterClass || ALL} onValueChange={v => setFilterClass(v === ALL ? '' : v)}>
                    <SelectTrigger className="w-32"><SelectValue placeholder="ทุกชั้น" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL}>ทุกชั้น</SelectItem>
                        {CLASS_OPTIONS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={filterType || ALL} onValueChange={v => setFilterType(v === ALL ? '' : v)}>
                    <SelectTrigger className="w-32"><SelectValue placeholder="ทุกประเภท" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL}>ทุกประเภท</SelectItem>
                        <SelectItem value="add">บวกคะแนนความดี</SelectItem>
                        <SelectItem value="deduct">หักคะแนนพฤติกรรม</SelectItem>
                        <SelectItem value="reward">แลกของรางวัล 🎁</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={filterSemester || undefined} onValueChange={setFilterSemester} disabled={isTermPending}>
                    <SelectTrigger className="w-32"><SelectValue placeholder="ภาคเรียน" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="1">ภาคเรียน 1</SelectItem>
                        <SelectItem value="2">ภาคเรียน 2</SelectItem>
                    </SelectContent>
                </Select>
                <Input className="w-24" value={filterYear} onChange={e => setFilterYear(e.target.value)} placeholder={currentYear} />
                <div className="relative flex-1 min-w-40">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input className="pl-9" placeholder="ค้นหาชื่อ..." value={searchName} onChange={e => setSearchName(e.target.value)} />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">ประวัติการบันทึก ({filteredRecords.length} รายการ)</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <TableSkeleton rows={6} cols={4} className="py-4" />
                    ) : filteredRecords.length === 0 ? (
                        <p className="text-center py-8 text-muted-foreground">ไม่มีข้อมูล</p>
                    ) : (
                        <div className="space-y-2">
                            {filteredRecords.map(r => {
                                const isReward = isRewardDeductionRecord(r);
                                return (
                                <div
                                    key={r.id}
                                    className={cn(
                                        'flex items-start gap-3 p-3 rounded-lg border',
                                        r.type === 'add'
                                            ? 'border-emerald-200 bg-emerald-50/50'
                                            : isReward
                                                ? 'border-bank-virtue-border bg-bank-virtue-soft/60'
                                                : 'border-destructive/30 bg-destructive/5',
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 tabular-nums',
                                            r.type === 'add'
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : isReward
                                                    ? 'bg-bank-virtue-soft text-bank-virtue-ink border border-bank-virtue-border'
                                                    : 'bg-destructive/15 text-destructive',
                                        )}
                                    >
                                        {r.type === 'add' ? `+${r.score}` : `-${r.score}`}
                                    </div>
                                    <PersonAvatar name={r.students?.name ?? '—'} photoUrl={r.students?.photo_url} size="sm" className="flex-shrink-0 mt-0.5" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-medium">{r.students?.name ?? '—'}</span>
                                            <Badge variant="outline" className="text-xs">{r.students?.class}</Badge>
                                            {(() => {
                                                const meta = isReward ? getCategoryMeta('reward') : getCategoryMeta(r.category);
                                                return (
                                                    <Badge 
                                                        variant="outline" 
                                                        className={cn("text-xs font-medium", meta.color)}
                                                    >
                                                        {meta.label}
                                                    </Badge>
                                                );
                                            })()}
                                        </div>
                                        <p className="text-sm mt-0.5">{r.reason}</p>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {r.recorded_by && `บันทึกโดย ${r.recorded_by} · `}
                                            {new Date(r.created_at).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })}
                                        </p>
                                    </div>
                                    {isAdmin && (
                                        <Button size="icon" variant="ghost" className="flex-shrink-0" onClick={() => setDeleteId(r.id)} aria-label="ลบรายการ">
                                            <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                                        </Button>
                                    )}
                                </div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            <ConfirmDialog
                open={!!deleteId}
                onOpenChange={() => setDeleteId(null)}
                onConfirm={handleDelete}
                title="ลบรายการคะแนนนี้?"
                description="รายการที่ลบแล้วจะไม่สามารถกู้คืนได้"
            />
        </div>
    );
}

// ===== Tab Bulk: บันทึกคะแนนหลายคนพร้อมกัน =====
function BulkRecordTab({ toast, triggerRefresh, refreshKey, soundEnabled, activeTerm, isTermPending }: { 
    toast: ReturnType<typeof useToast>['toast'];
    triggerRefresh: () => void;
    refreshKey: number;
    soundEnabled: boolean;
} & TermTabProps) {
    const [selectedClass, setSelectedClass] = useState('');
    const [students, setStudents] = useState<Student[]>([]);
    const [studentScoresMap, setStudentScoresMap] = useState<Record<string, { total: number; available: number }>>({});
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [type, setType] = useState<'add' | 'deduct'>('add');
    const [category, setCategory] = useState('publicMind');
    const [reason, setReason] = useState('');
    const [score, setScore] = useState('1');
    const [recorder, setRecorder] = useState<RecorderValue>(EMPTY_RECORDER);
    const { semester, setSemester, academicYear, setAcademicYear } = useTermFilterState(activeTerm, isTermPending);
    const [isSaving, setIsSaving] = useState(false);
    const saveLockRef = useRef(false);
    const [isLoadingStudents, setIsLoadingStudents] = useState(false);

    useEffect(() => {
        setStudents([]);
        setSelectedIds(new Set());
        setStudentScoresMap({});
        if (!selectedClass) return;

        let active = true;
        setIsLoadingStudents(true);
        studentsService.getByClass(selectedClass).then(({ data }) => {
            if (!active) return;
            setStudents((data || []) as Student[]);
            setIsLoadingStudents(false);
        });

        return () => {
            active = false;
        };
    }, [selectedClass]);

    // Pre-fetch คะแนนสะสมล่วงหน้าสำหรับนักเรียนทุกคนในห้องเพื่อแสดงในรายการเลือก
    useEffect(() => {
        setStudentScoresMap({});
        if (isTermPending || students.length === 0) return;
        let active = true;
        const ids = students.map(s => s.id);
        conductService.getAccumulatedScoresForStudents(ids, academicYear).then(scoresMap => {
            if (active) {
                setStudentScoresMap(scoresMap);
            }
        }).catch(() => {});

        return () => {
            active = false;
        };
    }, [students, academicYear, refreshKey, isTermPending]);

    useEffect(() => {
        return () => {
            stopConductChime();
            stopThaiSpeech();
        };
    }, []);

    const toggleStudent = (id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    const allSelected = students.length > 0 && selectedIds.size === students.length;
    const someSelected = selectedIds.size > 0 && selectedIds.size < students.length;

    const toggleAll = () => {
        setSelectedIds(allSelected ? new Set() : new Set(students.map(s => s.id)));
    };

    const parsedScore = Math.max(1, Math.min(100, parseInt(score, 10) || 1));
    const activeCategory = category || (type === 'add' ? 'publicMind' : 'discipline');
    const presets = PRESET_REASONS[type];
    const categoryPreset = presets.find(p => p.category === activeCategory);

    const handleBulkSave = async () => {
        if (saveLockRef.current || isSaving) return;
        const currentStudentIds = new Set(students.map(s => s.id));
        const validSelectedIds = Array.from(selectedIds).filter(id => currentStudentIds.has(id));

        if (validSelectedIds.length === 0) {
            toast({ variant: 'destructive', title: 'กรุณาเลือกนักเรียนอย่างน้อย 1 คน' });
            return;
        }
        if (!reason.trim()) {
            toast({ variant: 'destructive', title: 'กรุณาระบุเหตุผล' });
            return;
        }
        if (!recorder.name || (!recorder.staffId && !recorder.administratorId)) {
            toast({ variant: 'destructive', title: 'กรุณาเลือกผู้บันทึก', description: 'เลือกครูหรือผู้บริหารก่อนบันทึกคะแนนความดี' });
            return;
        }

        // ล็อกสถานะบันทึกทันทีเพื่อป้องกัน double-submit
        saveLockRef.current = true;
        setIsSaving(true);

        try {
            // หยุดเสียงสังเคราะห์หรือเสียงพูดก่อนหน้าทันทีเพื่อให้ตอบสนองใน 0 วินาที
            stopConductChime();
            stopThaiSpeech();

            // R1: ส่งเสียงเอฟเฟกต์ Chime สังเคราะห์ทันทีในเสี้ยววินาที (Zero Latency)
            if (soundEnabled) {
                playConductChime(type);
                const bulkSpeech = formatConductBulkSpeech(type, validSelectedIds.length, parsedScore);
                void speakThai(bulkSpeech);
            }

            const records = validSelectedIds.map(student_id => ({
                student_id,
                type,
                score: parsedScore,
                category: activeCategory,
                reason: reason.trim(),
                recorded_by: recorder.name || null,
                recorded_by_staff_id: recorder.staffId,
                recorded_by_administrator_id: recorder.administratorId,
                academic_year: academicYear,
                semester: semester || activeTerm?.sem || '2',
            }));

            try {
                const { error } = await conductService.insertBulk(records);
                if (error) throw error;
            } catch (err: unknown) {
                stopConductChime();
                stopThaiSpeech();
                const message = err instanceof Error ? err.message : (err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : 'เกิดข้อผิดพลาดในการเชื่อมต่อเครือข่าย');
                toast({ variant: 'destructive', title: 'บันทึกไม่สำเร็จ', description: message });
                return;
            }
            toast({
                title: `${type === 'add' ? '+ บวก' : '− หัก'}คะแนนสำเร็จ`,
                description: `${validSelectedIds.length} คน · ${parsedScore} คะแนน · ${reason}`,
            });
            // reset selection + reason; keep class/type/category for quick re-use
            setSelectedIds(new Set());
            setReason('');
            setScore('1');

            triggerRefresh();
        } finally {
            saveLockRef.current = false;
            setIsSaving(false);
        }
    };

    const saveLabel = selectedIds.size === 0
        ? 'เลือกนักเรียนก่อน'
        : `${type === 'add' ? 'บวก' : 'หัก'} ${parsedScore} คะแนน · ${selectedIds.size} คน`;

    const saveBtnClass = type === 'add'
        ? 'bg-green-600 hover:bg-green-700 active:bg-green-800'
        : 'bg-red-600 hover:bg-red-700 active:bg-red-800';

    return (
        /* Mobile: single column + sticky save bar
           Desktop (md+): 2-column side-by-side, save button inside Step-2 card */
        <div className="pt-4 pb-28 md:pb-4">
            <div className="grid md:grid-cols-2 md:items-start gap-4">

            {/* ──────────── ขั้นที่ 1: เลือกนักเรียน ──────────── */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold flex-shrink-0">1</span>
                        เลือกนักเรียน
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {/* ชั้น + ภาคเรียน */}
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                            <Label>ชั้น/ห้อง *</Label>
                            <Select value={selectedClass || undefined} onValueChange={setSelectedClass} disabled={isSaving}>
                                <SelectTrigger className="h-11">
                                    <SelectValue placeholder="เลือกชั้น" />
                                </SelectTrigger>
                                <SelectContent>
                                    {CLASS_OPTIONS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label>ภาคเรียน</Label>
                            <Select value={semester || undefined} onValueChange={setSemester} disabled={isSaving || isTermPending}>
                                <SelectTrigger className="h-11"><SelectValue placeholder="ภาคเรียน" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">ภาคเรียน 1</SelectItem>
                                    <SelectItem value="2">ภาคเรียน 2</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* รายชื่อนักเรียน */}
                    {selectedClass && (
                        <div className="space-y-2">
                            {/* Select-all bar — full-width tappable */}
                            <button
                                type="button"
                                onClick={toggleAll}
                                disabled={isSaving}
                                className={cn(
                                    "w-full flex items-center justify-between bg-muted/60 hover:bg-muted active:bg-muted rounded-xl px-4 py-3 transition-colors",
                                    isSaving && "opacity-60 cursor-not-allowed"
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    {/* Custom checkbox */}
                                    <div className={`w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                                        allSelected ? 'bg-primary border-primary' : someSelected ? 'border-primary bg-primary/20' : 'border-muted-foreground/50'
                                    }`}>
                                        {allSelected && <Check className="w-4 h-4 text-primary-foreground" />}
                                        {someSelected && <div className="w-2.5 h-0.5 bg-primary rounded" />}
                                    </div>
                                    <span className="font-semibold text-sm">เลือกทั้งห้อง</span>
                                </div>
                                <Badge variant={selectedIds.size > 0 ? 'default' : 'secondary'} className="text-sm font-bold">
                                    {selectedIds.size} / {students.length} คน
                                </Badge>
                            </button>

                            {/* Student rows */}
                            {isLoadingStudents ? (
                                <TableSkeleton rows={5} cols={2} className="py-2" />
                            ) : students.length === 0 ? (
                                <p className="text-center py-6 text-muted-foreground text-sm">ไม่มีนักเรียนในชั้นนี้</p>
                            ) : (
                                <div className="divide-y rounded-xl border overflow-hidden">
                                    {students.map(s => {
                                        const isSelected = selectedIds.has(s.id);
                                        return (
                                            <button
                                                key={s.id}
                                                type="button"
                                                onClick={() => toggleStudent(s.id)}
                                                disabled={isSaving}
                                                className={cn(
                                                    "w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors",
                                                    isSelected ? 'bg-primary/10' : 'bg-background hover:bg-muted/40',
                                                    isSaving && "opacity-60 cursor-not-allowed"
                                                )}
                                            >
                                                {/* Checkbox */}
                                                <div className={`w-6 h-6 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                                                    isSelected ? 'bg-primary border-primary scale-110' : 'border-muted-foreground/40'
                                                }`}>
                                                    {isSelected && <Check className="w-4 h-4 text-primary-foreground" />}
                                                </div>
                                                {/* Avatar */}
                                                <PersonAvatar name={s.name} photoUrl={s.photo_url} size="sm" />
                                                {/* Name + class number + Current points */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <p className={`text-sm font-medium truncate ${isSelected ? 'text-primary' : ''}`}>
                                                            {s.name}
                                                        </p>
                                                        {s.class_number && (
                                                            <span className="text-xs text-muted-foreground">เลขที่ {s.class_number}</span>
                                                        )}
                                                    </div>
                                                    {studentScoresMap[s.id] && (
                                                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                                                            <span className="font-semibold text-amber-700">สะสม {studentScoresMap[s.id].total}</span>
                                                            <span>·</span>
                                                            <span className="font-semibold text-emerald-700">แลกได้ {studentScoresMap[s.id].available}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                {/* Gender dot */}
                                                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                                                    s.gender === 'male' ? 'bg-blue-400' : 'bg-amber-400'
                                                }`} />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* ──────────── ขั้นที่ 2: รายละเอียดคะแนน ──────────── */}
            {/* md:sticky md:top-4 — stays in view while scrolling the student list */}
            <Card className="md:sticky md:top-4">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold flex-shrink-0">2</span>
                        รายละเอียดคะแนน
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* บวก / หัก */}
                    <div className="grid grid-cols-2 gap-3">
                        <Button
                            type="button"
                            variant={type === 'add' ? 'default' : 'outline'}
                            className={`h-12 gap-2 text-base font-semibold ${
                                type === 'add'
                                    ? 'bg-green-600 hover:bg-green-700 border-green-600'
                                    : 'border-green-300 text-green-700 hover:bg-green-50'
                            }`}
                            onClick={() => { setType('add'); setCategory('publicMind'); setReason(''); }}
                            disabled={isSaving}
                        >
                            <Plus className="w-5 h-5" /> บวกคะแนน
                        </Button>
                        <Button
                            type="button"
                            variant={type === 'deduct' ? 'default' : 'outline'}
                            className={`h-12 gap-2 text-base font-semibold ${
                                type === 'deduct'
                                    ? 'bg-red-600 hover:bg-red-700 border-red-600'
                                    : 'border-red-300 text-red-700 hover:bg-red-50'
                            }`}
                            onClick={() => { setType('deduct'); setCategory('discipline'); setReason(''); }}
                            disabled={isSaving}
                        >
                            <Minus className="w-5 h-5" /> หักคะแนน
                        </Button>
                    </div>

                    {/* หมวดหมู่ */}
                    <div className="space-y-2">
                        <Label>หมวดหมู่</Label>
                        <div className="flex flex-wrap gap-2">
                            {presets.map(p => {
                                const isSelected = activeCategory === p.category;
                                const meta = getCategoryMeta(p.category);
                                return (
                                    <Badge
                                        key={p.category}
                                        variant="outline"
                                        className={cn(
                                            "cursor-pointer transition-colors py-1.5 px-3 text-sm",
                                            isSelected 
                                                ? meta.color 
                                                : 'border-muted-foreground/20 text-muted-foreground hover:bg-muted',
                                            isSaving && "opacity-50 pointer-events-none"
                                        )}
                                        onClick={() => !isSaving && setCategory(p.category)}
                                    >
                                        {meta.label}
                                    </Badge>
                                );
                            })}
                        </div>
                    </div>

                    {/* เหตุผลสำเร็จรูป */}
                    {categoryPreset && (
                        <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">เหตุผลสำเร็จรูป — กดเพื่อเลือก</Label>
                            <div className="flex flex-wrap gap-2">
                                {categoryPreset.reasons.map(r => (
                                    <Badge
                                        key={r}
                                        variant={reason === r ? 'default' : 'secondary'}
                                        className={cn(
                                            "cursor-pointer py-1.5 px-3 text-sm",
                                            isSaving && "opacity-50 pointer-events-none"
                                        )}
                                        onClick={() => !isSaving && setReason(r)}
                                    >
                                        {r}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* เหตุผล (กรอกเอง) */}
                    <div className="space-y-1">
                        <Label>เหตุผล *</Label>
                        <Textarea
                            placeholder="ระบุเหตุผล..."
                            rows={2}
                            value={reason}
                            onChange={e => setReason(e.target.value)}
                            className="text-base resize-none"
                            disabled={isSaving}
                        />
                    </div>

                    {/* จำนวนคะแนน — large tap targets */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>จำนวนคะแนน</Label>
                            <span className="text-xs text-muted-foreground">คะแนนด่วน:</span>
                        </div>

                        {/* Quick score buttons [1, 2, 5, 10] */}
                        <div className="grid grid-cols-4 gap-2">
                            {QUICK_SCORES.map(q => {
                                const isSelected = parsedScore === q && score.trim() === String(q);
                                return (
                                    <Button
                                        key={q}
                                        type="button"
                                        variant={isSelected ? 'default' : 'outline'}
                                        className={cn(
                                            "h-11 font-bold text-base transition-all",
                                            isSelected
                                                ? (type === 'add'
                                                    ? 'bg-green-600 hover:bg-green-700 text-white border-green-600 shadow-sm'
                                                    : 'bg-red-600 hover:bg-red-700 text-white border-red-600 shadow-sm')
                                                : 'hover:bg-muted text-foreground'
                                        )}
                                        onClick={() => setScore(String(q))}
                                        disabled={isSaving}
                                    >
                                        {type === 'add' ? `+${q}` : `-${q}`}
                                    </Button>
                                );
                            })}
                        </div>

                        {/* Manual +/- and input */}
                        <div className="flex items-center gap-3 pt-1">
                            <Button
                                type="button" variant="outline" size="icon"
                                className="h-12 w-12 flex-shrink-0"
                                onClick={() => setScore(s => {
                                    const cur = parseInt(s, 10);
                                    if (isNaN(cur) || cur <= 1) return '1';
                                    if (cur > 100) return '100';
                                    return String(cur - 1);
                                })}
                                disabled={isSaving}
                            >
                                <Minus className="w-5 h-5" />
                            </Button>
                            <Input
                                type="number" min={1} max={100}
                                className="h-12 text-center text-xl font-bold w-24"
                                value={score}
                                onChange={e => setScore(e.target.value)}
                                onBlur={() => {
                                    const val = parseInt(score, 10);
                                    if (isNaN(val) || val < 1) setScore('1');
                                    else if (val > 100) setScore('100');
                                    else setScore(String(val));
                                }}
                                disabled={isSaving}
                            />
                            <Button
                                type="button" variant="outline" size="icon"
                                className="h-12 w-12 flex-shrink-0"
                                onClick={() => setScore(s => {
                                    const cur = parseInt(s, 10);
                                    if (isNaN(cur) || cur < 1) return '1';
                                    if (cur >= 100) return '100';
                                    return String(cur + 1);
                                })}
                                disabled={isSaving}
                            >
                                <Plus className="w-5 h-5" />
                            </Button>
                            <span className="text-sm text-muted-foreground">คะแนน (1–100)</span>
                        </div>
                    </div>

                    {/* ผู้บันทึก */}
                    <RecorderSelect label="ผู้บันทึก (ครู/ผอ.)" value={recorder} onChange={setRecorder} lockForNonAdmin required />

                    {/* ปีการศึกษา */}
                    <div className="space-y-1">
                        <Label>ปีการศึกษา</Label>
                        <Input className="max-w-xs" value={academicYear} onChange={e => setAcademicYear(e.target.value)} disabled={isSaving} />
                    </div>

                    {/* Desktop: save button inside card */}
                    <Button
                        className={`w-full h-12 text-base gap-2 font-semibold hidden md:flex ${saveBtnClass}`}
                        onClick={handleBulkSave}
                        disabled={isSaving || isLoadingStudents || selectedIds.size === 0}
                    >
                        {type === 'add' ? <Plus className="w-5 h-5" /> : <Minus className="w-5 h-5" />}
                        {isSaving ? 'กำลังบันทึก...' : saveLabel}
                    </Button>
                </CardContent>
            </Card>

            {/* ──────── Mobile sticky save bar (hidden on md+) ──────── */}
            <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background/95 backdrop-blur-md border-t p-3">
                <Button
                    className={`w-full h-14 text-base gap-2 font-semibold rounded-xl ${saveBtnClass}`}
                    onClick={handleBulkSave}
                    disabled={isSaving || isLoadingStudents || selectedIds.size === 0}
                >
                    {isSaving ? (
                        'กำลังบันทึก...'
                    ) : (
                        <>
                            {type === 'add' ? <Plus className="w-5 h-5" /> : <Minus className="w-5 h-5" />}
                            {saveLabel}
                        </>
                    )}
                </Button>
            </div>
        </div>
    </div>
);
}
