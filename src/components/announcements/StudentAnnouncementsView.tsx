import React from 'react';
import {Download, ExternalLink} from 'lucide-react';
import type {Announcement} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {TiltCard} from '../ui/TiltCard';
import {CardGridSkeleton, EmptyState, SafeCoverImage} from '../ui/EmptyState';
import {sanitizeHttpUrl} from '../../lib/sanitize';

interface StudentAnnouncementsViewProps {
  announcements: Announcement[];
  loading: boolean;
  t: TranslationDict;
}

export const StudentAnnouncementsView: React.FC<StudentAnnouncementsViewProps> = ({
  announcements,
  loading,
  t,
}) => {
  if (loading) {
    return <CardGridSkeleton count={4} />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-[#171717] dark:text-white text-balance">
          {t.announcementsTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#777777] dark:text-[#A3A3A3] max-w-2xl">
          {t.announcementsSubtitle}
        </p>
      </div>

      {announcements.length === 0 ? (
        <EmptyState title={t.noAnnouncementsTitle} description={t.noAnnouncementsDesc} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {announcements.map((item, idx) => {
            const safeUrl = sanitizeHttpUrl(item.download_url);
            return (
              <TiltCard
                key={item.id}
                className="glass-card rounded-3xl flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#F7F7F7] dark:bg-[#09090B] relative">
                    <SafeCoverImage
                      src={item.image_url}
                      alt={item.name}
                      fallbackIndex={idx + 1}
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <p className="text-xs font-mono font-semibold text-[#9A7B00] dark:text-[#F5D900] truncate">
                      <span>{item.category || 'Software'}</span>
                      {item.version && (
                        <>
                          <span className="mx-1.5 text-[#777777] dark:text-[#A3A3A3]" aria-hidden="true">·</span>
                          <span>{item.version}</span>
                        </>
                      )}
                    </p>
                    <h3 className="text-lg font-bold text-[#171717] dark:text-white leading-snug">
                      {item.name}
                    </h3>
                    <p className="text-sm text-[#777777] dark:text-[#A3A3A3] leading-relaxed line-clamp-3">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="liquid-btn liquid-btn-primary w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl font-bold text-sm whitespace-nowrap"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      <span>{t.downloadNow}</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-80 shrink-0" />
                    </a>
                  ) : null}
                </div>
              </TiltCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
