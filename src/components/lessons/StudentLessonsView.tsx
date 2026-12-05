import React, {useEffect, useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowLeft,
  Eye,
  FileText,
  FolderOpen,
  BookOpen,
} from 'lucide-react';
import type {Folder, LastReadLesson, Lesson} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {TiltCard} from '../ui/TiltCard';
import {CardGridSkeleton, EmptyState, SafeCoverImage} from '../ui/EmptyState';
import {PdfLessonViewer} from './PdfLessonViewer';
import {formatBytes, sanitizeHttpUrl} from '../../lib/sanitize';

interface StudentLessonsViewProps {
  folders: Folder[];
  lessons: Lesson[];
  loading: boolean;
  selectedFolderId: string | null;
  selectedLessonId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  onOpenLesson: (lesson: Lesson, folderTitle: string) => void;
  lastRead: LastReadLesson | null;
  t: TranslationDict;
}

export const StudentLessonsView: React.FC<StudentLessonsViewProps> = ({
  folders,
  lessons,
  loading,
  selectedFolderId,
  selectedLessonId,
  onSelectFolder,
  onOpenLesson,
  lastRead,
  t,
}) => {
  const activeFolder = useMemo(
    () => folders.find((f) => f.id === selectedFolderId) || null,
    [folders, selectedFolderId],
  );

  const folderLessons = useMemo(() => {
    if (!selectedFolderId) return [];
    return lessons
      .filter((l) => l.folder_id === selectedFolderId)
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [lessons, selectedFolderId]);

  const activeLesson = useMemo(() => {
    if (!folderLessons.length) return null;
    return folderLessons.find((l) => l.id === selectedLessonId) || folderLessons[0];
  }, [folderLessons, selectedLessonId]);

  // Auto-open first lesson when entering a non-empty folder if none selected
  useEffect(() => {
    if (activeFolder && folderLessons.length > 0 && !selectedLessonId) {
      onOpenLesson(folderLessons[0], activeFolder.title);
    }
  }, [activeFolder, folderLessons, selectedLessonId, onOpenLesson]);

  if (loading) {
    return <CardGridSkeleton count={6} />;
  }

  // Folder detail + inline PDF reader
  if (activeFolder) {
    const safePdfUrl = activeLesson ? sanitizeHttpUrl(activeLesson.pdf_url) : null;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectFolder(null)}
              className="liquid-btn liquid-btn-glass min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              <span>{t.backToFolders}</span>
            </button>
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-[#171717] dark:text-white truncate">
                {activeFolder.title}
              </h2>
              {activeFolder.description && (
                <p className="text-xs text-[#777777] dark:text-[#A3A3A3] truncate">
                  {activeFolder.description}
                </p>
              )}
            </div>
          </div>

          <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-mono font-semibold bg-[#F7F7F7] dark:bg-[#171717] border border-black/10 dark:border-white/10 text-[#777777] dark:text-[#A3A3A3] tabular-nums">
            {folderLessons.length} {t.lessonsCount}
          </span>
        </div>

        {folderLessons.length === 0 ? (
          <EmptyState title={t.noLessonsTitle} description={t.noLessonsDesc} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Ordered Lessons List */}
            <div className="lg:col-span-4 glass-surface rounded-3xl p-3 space-y-1.5">
              {folderLessons.map((lesson, idx) => {
                const isSelected = activeLesson?.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onOpenLesson(lesson, activeFolder.title)}
                    className={`w-full min-h-[56px] flex items-center gap-3 rounded-2xl px-3.5 py-3 text-start transition-all ${
                      isSelected
                        ? 'liquid-nav-active text-[#171717] dark:text-white'
                        : 'border border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#171717] dark:text-[#A3A3A3]'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs font-bold tabular-nums w-6 shrink-0 ${
                        isSelected
                          ? 'text-[#B89B00] dark:text-[#F5D900]'
                          : 'text-[#777777] dark:text-[#A3A3A3]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate text-[#171717] dark:text-white">
                        {lesson.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[#777777] dark:text-[#A3A3A3] tabular-nums">
                        <span>{formatBytes(lesson.file_size)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lesson.view_count} {t.viewsCount}
                        </span>
                      </div>
                    </div>
                    <FileText
                      className={`h-4 w-4 shrink-0 ${
                        isSelected
                          ? 'text-[#E6C200] dark:text-[#F5D900]'
                          : 'text-[#777777] dark:text-[#A3A3A3]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Inline PDF Reader */}
            <div className="lg:col-span-8 glass-surface rounded-3xl overflow-hidden">
              {activeLesson && safePdfUrl ? (
                <div>
                  <div className="px-5 py-4 border-b border-black/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#171717]">
                    <h3 className="text-base font-bold text-[#171717] dark:text-white truncate">
                      {activeLesson.title}
                    </h3>
                    {activeLesson.description && (
                      <p className="text-xs text-[#777777] dark:text-[#A3A3A3] mt-0.5">
                        {activeLesson.description}
                      </p>
                    )}
                  </div>

                  <PdfLessonViewer
                    pdfUrl={safePdfUrl}
                    title={activeLesson.title}
                    fileName={activeLesson.file_name}
                    t={t}
                  />
                </div>
              ) : (
                <div className="p-12 text-center text-sm text-[#777777] dark:text-[#A3A3A3]">
                  {t.selectLessonPrompt}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Folders Grid View
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#171717] dark:text-white text-balance">
            {t.foldersTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#777777] dark:text-[#A3A3A3] max-w-2xl">
            {t.foldersSubtitle}
          </p>
        </div>
      </div>

      {/* Continue where you left off */}
      {lastRead && (
        <motion.div
          initial={{opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          className="glass-surface rounded-3xl p-4 md:p-5 flex flex-wrap items-center justify-between gap-4 border-[#E6C200]/45 dark:border-[#F5D900]/40"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/35 dark:border-[#F5D900]/30 text-[#B89B00] dark:text-[#F5D900] flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#B89B00] dark:text-[#F5D900]">
                {t.continueWhereLeftOff}
              </p>
              <p className="text-sm font-bold text-[#171717] dark:text-white truncate">
                {lastRead.folderTitle} / {lastRead.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const targetLesson = lessons.find((l) => l.id === lastRead.lessonId);
              if (targetLesson) {
                onSelectFolder(lastRead.folderId);
                onOpenLesson(targetLesson, lastRead.folderTitle);
              }
            }}
            className="liquid-btn liquid-btn-primary min-h-[44px] rounded-xl px-5 py-2 text-xs font-bold whitespace-nowrap"
          >
            {t.continueReading}
          </button>
        </motion.div>
      )}

      {folders.length === 0 ? (
        <EmptyState title={t.noFoldersTitle} description={t.noFoldersDesc} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {folders
            .slice()
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((folder, index) => {
              const count = lessons.filter((l) => l.folder_id === folder.id).length;
              const views = lessons
                .filter((l) => l.folder_id === folder.id)
                .reduce((acc, l) => acc + (l.view_count || 0), 0);

              return (
                <TiltCard
                  key={folder.id}
                  onClick={() => onSelectFolder(folder.id)}
                  className="glass-surface rounded-3xl cursor-pointer group hover:border-[#E6C200]/65 dark:hover:border-[#F5D900]/55 transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F7F7F7] dark:bg-[#090909] relative">
                    <SafeCoverImage
                      src={folder.cover_url}
                      alt={folder.title}
                      fallbackIndex={index}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 start-4 end-4 flex items-center justify-between text-xs text-white font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderOpen className="h-3.5 w-3.5 text-[#F5D900]" />
                        {count} {t.lessonsCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-white/90">
                        <Eye className="h-3.5 w-3.5" />
                        {views}
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-[#171717] dark:text-white group-hover:text-[#B89B00] dark:group-hover:text-[#F5D900] transition-colors">
                      {folder.title}
                    </h3>
                    {folder.description && (
                      <p className="mt-1.5 text-sm text-[#777777] dark:text-[#A3A3A3] line-clamp-2 leading-relaxed">
                        {folder.description}
                      </p>
                    )}
                  </div>
                </TiltCard>
              );
            })}
        </div>
      )}
    </div>
  );
};
