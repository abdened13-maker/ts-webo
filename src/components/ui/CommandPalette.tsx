import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Search, FolderOpen, FileText, Package, Award, Code2, X} from 'lucide-react';
import type {Announcement, CodeSnippet, Folder, GradeRecord, Lesson} from '../../types';
import type {TranslationDict} from '../../i18n/translations';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  folders: Folder[];
  lessons: Lesson[];
  grades: GradeRecord[];
  announcements: Announcement[];
  snippets?: CodeSnippet[];
  onSelectFolder: (folderId: string) => void;
  onSelectLesson: (lesson: Lesson) => void;
  onSelectGrade: (grade: GradeRecord) => void;
  onSelectAnnouncement: () => void;
  onSelectSnippet?: (snippet: CodeSnippet) => void;
  t: TranslationDict;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  folders,
  lessons,
  grades,
  announcements,
  snippets = [],
  onSelectFolder,
  onSelectLesson,
  onSelectGrade,
  onSelectAnnouncement,
  onSelectSnippet,
  t,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedFolders = folders
      .filter((f) => !q || f.title.toLowerCase().includes(q) || f.description.toLowerCase().includes(q))
      .slice(0, 4);
    const matchedLessons = lessons
      .filter(
        (l) =>
          !q ||
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          (l.file_name || '').toLowerCase().includes(q),
      )
      .slice(0, 5);
    const matchedGrades = grades
      .filter((g) => !q || g.title.toLowerCase().includes(q) || g.notes.toLowerCase().includes(q))
      .slice(0, 4);
    const matchedAnnouncements = announcements
      .filter((a) => !q || a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q))
      .slice(0, 4);
    const matchedSnippets = snippets
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .slice(0, 4);
    return {matchedFolders, matchedLessons, matchedGrades, matchedAnnouncements, matchedSnippets};
  }, [query, folders, lessons, grades, announcements, snippets]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.15}}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 pt-20"
          onClick={onClose}
        >
          <motion.div
            initial={{opacity: 0, y: -12, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: -12, scale: 0.98}}
            transition={{duration: 0.18}}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-panel w-full max-w-xl rounded-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200/70 dark:border-white/10">
              <Search className="h-5 w-5 text-lime-700 dark:text-[#d1fe17] shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="liquid-btn liquid-btn-glass min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl"
                aria-label={t.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {results.matchedFolders.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {t.foldersTitle}
                  </p>
                  <div className="space-y-1">
                    {results.matchedFolders.map((folder) => (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => {
                          onSelectFolder(folder.id);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-[#d1fe17]/15 transition-colors"
                      >
                        <FolderOpen className="h-4 w-4 text-lime-700 dark:text-[#d1fe17] shrink-0" />
                        <span className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                          {folder.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedLessons.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {t.tabLessons}
                  </p>
                  <div className="space-y-1">
                    {results.matchedLessons.map((lesson) => (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          onSelectLesson(lesson);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-[#d1fe17]/15 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="h-4 w-4 text-lime-700 dark:text-[#d1fe17] shrink-0" />
                          <span className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                            {lesson.title}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                          {lesson.view_count} {t.viewsCount}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedGrades.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {t.tabGrades}
                  </p>
                  <div className="space-y-1">
                    {results.matchedGrades.map((grade) => (
                      <button
                        key={grade.id}
                        type="button"
                        onClick={() => {
                          onSelectGrade(grade);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-[#d1fe17]/15 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Award className="h-4 w-4 text-lime-700 dark:text-[#d1fe17] shrink-0" />
                          <span className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                            {grade.title}
                          </span>
                        </div>
                        {grade.score_label && (
                          <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                            {grade.score_label}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedAnnouncements.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {t.tabAnnouncements}
                  </p>
                  <div className="space-y-1">
                    {results.matchedAnnouncements.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectAnnouncement();
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-[#d1fe17]/15 transition-colors"
                      >
                        <Package className="h-4 w-4 text-lime-700 dark:text-[#d1fe17] shrink-0" />
                        <span className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                          {item.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedSnippets.length > 0 && onSelectSnippet && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {t.snippets}
                  </p>
                  <div className="space-y-1">
                    {results.matchedSnippets.map((snippet) => (
                      <button
                        key={snippet.id}
                        type="button"
                        onClick={() => {
                          onSelectSnippet(snippet);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-[#d1fe17]/15 transition-colors"
                      >
                        <Code2 className="h-4 w-4 text-lime-700 dark:text-[#d1fe17] shrink-0" />
                        <span className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                          {snippet.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.matchedFolders.length === 0 &&
                results.matchedLessons.length === 0 &&
                results.matchedGrades.length === 0 &&
                results.matchedAnnouncements.length === 0 &&
                results.matchedSnippets.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-zinc-400">
                    {t.noSearchResults}
                  </p>
                )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
