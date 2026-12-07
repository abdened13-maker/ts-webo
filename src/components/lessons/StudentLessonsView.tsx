import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowLeft,
  Eye,
  FolderOpen,
  BookOpen,
  X,
} from 'lucide-react';
import type {Folder, LastReadLesson, Lesson} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {TiltCard} from '../ui/TiltCard';
import {CardGridSkeleton, EmptyState, SafeCoverImage} from '../ui/EmptyState';
import {PdfLessonViewer} from './PdfLessonViewer';
import {PdfLessonBookCard} from './PdfLessonBookCard';
import {formatBytes, sanitizePdfUrl} from '../../lib/sanitize';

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
  const [readerOpen, setReaderOpen] = useState(false);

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
    if (!folderLessons.length || !selectedLessonId) return null;
    return folderLessons.find((l) => l.id === selectedLessonId) || null;
  }, [folderLessons, selectedLessonId]);

  // Open the E-Book Reader automatically if entered via Continue Reading or Search deep-link
  useEffect(() => {
    if (activeFolder && selectedLessonId && activeLesson) {
      setReaderOpen(true);
    } else if (!selectedFolderId) {
      setReaderOpen(false);
    }
  }, [activeFolder, selectedFolderId, selectedLessonId, activeLesson]);

  if (loading) {
    return <CardGridSkeleton count={6} />;
  }

  // Folder detail: Visual Digital Book Cards Grid + Spacious E-Book Reader Modal
  if (activeFolder) {
    const safePdfUrl = activeLesson ? sanitizePdfUrl(activeLesson.pdf_url) : null;

    return (
      <div className="space-y-6">
        {/* Clean Non-Overlapping Folder Header */}
        <div className="glass-toolbar rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                setReaderOpen(false);
                onSelectFolder(null);
              }}
              className="liquid-btn liquid-btn-glass min-h-[42px] inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              <span>{t.backToFolders}</span>
            </button>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-xl font-extrabold text-[#171717] dark:text-white truncate">
                {activeFolder.title}
              </h2>
              {activeFolder.description && (
                <p className="text-xs text-[#777777] dark:text-[#A3A3A3] truncate mt-0.5">
                  {activeFolder.description}
                </p>
              )}
            </div>
          </div>

          <span className="text-xs font-mono font-semibold text-[#777777] dark:text-[#A3A3A3] tabular-nums shrink-0">
            {folderLessons.length} {t.lessonsCount}
          </span>
        </div>

        {folderLessons.length === 0 ? (
          <EmptyState title={t.noLessonsTitle} description={t.noLessonsDesc} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {folderLessons.map((lesson, idx) => (
              <PdfLessonBookCard
                key={lesson.id}
                lesson={lesson}
                index={idx}
                t={t}
                isSelected={readerOpen && activeLesson?.id === lesson.id}
                onReadBook={() => {
                  onOpenLesson(lesson, activeFolder.title);
                  setReaderOpen(true);
                }}
              />
            ))}
          </div>
        )}

        {/* Spacious Built-In E-Book Reader Modal */}
        <AnimatePresence>
          {readerOpen && activeLesson && safePdfUrl && (
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.16}}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-5"
              onClick={() => setReaderOpen(false)}
            >
              <motion.div
                initial={{opacity: 0, scale: 0.97, y: 10}}
                animate={{opacity: 1, scale: 1, y: 0}}
                exit={{opacity: 0, scale: 0.97, y: 10}}
                transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                onClick={(e) => e.stopPropagation()}
                className="ds-popover w-full max-w-6xl rounded-3xl overflow-hidden flex flex-col max-h-[94vh]"
              >
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-black/10 dark:border-white/10">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-extrabold text-[#171717] dark:text-white truncate">
                      {activeLesson.title}
                    </h3>
                    <p className="text-xs font-mono text-[#777777] dark:text-[#A3A3A3] truncate">
                      {activeFolder.title} · {formatBytes(activeLesson.file_size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReaderOpen(false)}
                    className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl shrink-0 cursor-pointer"
                    aria-label={t.close}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <PdfLessonViewer
                  pdfUrl={safePdfUrl}
                  title={activeLesson.title}
                  fileName={activeLesson.file_name}
                  t={t}
                  heightClassName="min-h-[400px] h-[66vh] sm:h-[74vh]"
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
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
            className="liquid-btn liquid-btn-primary min-h-[44px] rounded-xl px-5 py-2 text-xs font-bold whitespace-nowrap cursor-pointer"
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
                  className="glass-card rounded-3xl cursor-pointer group"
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
