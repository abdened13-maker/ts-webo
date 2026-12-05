import {
  Award,
  Bell,
  BookOpen,
  LifeBuoy,
  Mail,
  Megaphone,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import type {NotificationEventType} from '../types';
import type {TranslationDict} from '../i18n/translations';

export function formatRelativeNotifTime(iso: string, t: TranslationDict): string {
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 45) return t.justNow;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t.minutesAgo.replace('{n}', String(diffMin));
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return t.hoursAgo.replace('{n}', String(diffHours));
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return t.daysAgo.replace('{n}', String(diffDays));
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleDateString();
  }
}

export function formatExactNotifTime(iso: string): string {
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function getNotificationEventMeta(
  type: NotificationEventType,
  t: TranslationDict,
) {
  switch (type) {
    case 'message':
      return {
        label: t.eventMessage,
        Icon: MessageSquare,
        badgeClass:
          'bg-[#E6C200]/16 dark:bg-[#F5D900]/16 text-[#B89B00] dark:text-[#F5D900] border-[#E6C200]/40 dark:border-[#F5D900]/35',
        glowClass: 'border-[#E6C200]/45 dark:border-[#F5D900]/40',
      };
    case 'lesson':
      return {
        label: t.eventLesson,
        Icon: BookOpen,
        badgeClass:
          'bg-[#E6C200]/16 dark:bg-[#F5D900]/16 text-[#B89B00] dark:text-[#F5D900] border-[#E6C200]/40 dark:border-[#F5D900]/35',
        glowClass: 'border-[#E6C200]/45 dark:border-[#F5D900]/40',
      };
    case 'announcement':
      return {
        label: t.eventAnnouncement,
        Icon: Megaphone,
        badgeClass:
          'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
        glowClass: 'border-amber-500/40 dark:border-amber-400/35',
      };
    case 'grade':
      return {
        label: t.eventGrade,
        Icon: Award,
        badgeClass:
          'bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/35',
        glowClass: 'border-green-500/40 dark:border-green-400/35',
      };
    case 'registration':
      return {
        label: t.eventRegistration,
        Icon: UserPlus,
        badgeClass:
          'bg-[#E6C200]/18 dark:bg-[#F5D900]/18 text-[#171717] dark:text-[#F5D900] border-[#E6C200]/45 dark:border-[#F5D900]/40',
        glowClass: 'border-[#E6C200]/50 dark:border-[#F5D900]/45',
      };
    case 'comment':
      return {
        label: t.eventComment,
        Icon: MessageSquare,
        badgeClass:
          'bg-[#E6C200]/16 dark:bg-[#F5D900]/16 text-[#B89B00] dark:text-[#F5D900] border-[#E6C200]/40 dark:border-[#F5D900]/35',
        glowClass: 'border-[#E6C200]/45 dark:border-[#F5D900]/40',
      };
    case 'contact':
      return {
        label: t.eventContact,
        Icon: Mail,
        badgeClass:
          'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
        glowClass: 'border-amber-500/40 dark:border-amber-400/35',
      };
    case 'support':
      return {
        label: t.eventSupport,
        Icon: LifeBuoy,
        badgeClass:
          'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/35',
        glowClass: 'border-red-500/40 dark:border-red-400/35',
      };
    default:
      return {
        label: t.eventSystem,
        Icon: Bell,
        badgeClass:
          'bg-black/5 dark:bg-white/10 text-[#171717] dark:text-[#E5E5E5] border-black/10 dark:border-white/15',
        glowClass: 'border-black/15 dark:border-white/15',
      };
  }
}
