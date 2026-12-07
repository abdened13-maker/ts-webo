import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  FolderPlus,
  Upload,
  GripVertical,
  Pencil,
  Trash2,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  X,
  Loader2,
} from 'lucide-react';
import type {Folder, Lesson, Profile} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {supabase, uploadToStorageWithProgress} from '../../lib/supabase';
import {dispatchServerPush} from '../../lib/pushClient';
import {formatBytes, sanitizePdfUrl, sanitizeText} from '../../lib/sanitize';
import {EmptyState, SafeCoverImage} from '../ui/EmptyState';
import {PdfLessonViewer} from '../lessons/PdfLessonViewer';
import {PdfLessonBookCard} from '../lessons/PdfLessonBookCard';

interface LessonsManagerViewProps {
  currentUser: Profile;
  folders: Folder[];
  lessons: Lesson[];
  onRefresh: () => Promise<void>;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const LessonsManagerView: React.FC<LessonsManagerViewProps> = ({
  currentUser,
  folders,
  lessons,
  onRefresh,
  t,
  onNotify,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [dragFolderId, setDragFolderId] = useState<string | null>(null);
  const [dragLessonId, setDragLessonId] = useState<string | null>(null);

  // Folder Modal
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [folderTitle, setFolderTitle] = useState('');
  const [folderDesc, setFolderDesc] = useState('');
  const [folderCoverFile, setFolderCoverFile] = useState<File | null>(null);
  const [folderSaving, setFolderSaving] = useState(false);
  const [folderProgress, setFolderProgress] = useState(0);

  // Lesson Modal
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [lessonPdfFile, setLessonPdfFile] = useState<File | null>(null);
  const [lessonSaving, setLessonSaving] = useState(false);
  const [lessonProgress, setLessonProgress] = useState(0);
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);

  const orderedFolders = useMemo(
    () => folders.slice().sort((a, b) => a.sort_order - b.sort_order),
    [folders],
  );

  const activeFolder = useMemo(
    () => orderedFolders.find((f) => f.id === selectedFolderId) || null,
    [orderedFolders, selectedFolderId],
  );

  const folderLessons = useMemo(() => {
    if (!selectedFolderId) return [];
    return lessons
      .filter((l) => l.folder_id === selectedFolderId)
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [lessons, selectedFolderId]);

  const openCreateFolder = () => {
    setEditingFolder(null);
    setFolderTitle('');
    setFolderDesc('');
    setFolderCoverFile(null);
    setFolderProgress(0);
    setFolderModalOpen(true);
  };

  const openEditFolder = (folder: Folder) => {
    setEditingFolder(folder);
    setFolderTitle(folder.title);
    setFolderDesc(folder.description);
    setFolderCoverFile(null);
    setFolderProgress(0);
    setFolderModalOpen(true);
  };

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = sanitizeText(folderTitle, 120);
    if (!title) return;
    setFolderSaving(true);
    setFolderProgress(0);

    try {
      let coverUrl = editingFolder?.cover_url || '';
      if (folderCoverFile) {
        coverUrl = await uploadToStorageWithProgress({
          bucket: 'covers',
          folderPrefix: currentUser.id,
          file: folderCoverFile,
          fallbackExt: 'jpg',
          onProgress: setFolderProgress,
        });
      }

      if (editingFolder) {
        const {error} = await supabase
          .from('folders')
          .update({
            title,
            description: sanitizeText(folderDesc, 500),
            cover_url: coverUrl,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingFolder.id);
        if (error) throw error;
      } else {
        const nextOrder = orderedFolders.length;
        const {error} = await supabase.from('folders').insert({
          title,
          description: sanitizeText(folderDesc, 500),
          cover_url: coverUrl,
          sort_order: nextOrder,
          created_by: currentUser.id,
        });
        if (error) throw error;
      }

      await onRefresh();
      setFolderModalOpen(false);
      onNotify('success', t.save);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save folder');
    } finally {
      setFolderSaving(false);
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      const {error} = await supabase.from('folders').delete().eq('id', folderId);
      if (error) throw error;
      if (selectedFolderId === folderId) setSelectedFolderId(null);
      await onRefresh();
      onNotify('success', t.delete);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete folder');
    }
  };

  const reorderFolders = async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= orderedFolders.length) return;
    const copy = orderedFolders.slice();
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);

    try {
      await Promise.all(
        copy.map((folder, idx) =>
          supabase.from('folders').update({sort_order: idx}).eq('id', folder.id),
        ),
      );
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Reorder failed');
    }
  };

  const openCreateLesson = () => {
    setEditingLesson(null);
    setLessonTitle('');
    setLessonDesc('');
    setLessonPdfFile(null);
    setLessonProgress(0);
    setLessonModalOpen(true);
  };

  const openEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonDesc(lesson.description);
    setLessonPdfFile(null);
    setLessonProgress(0);
    setLessonModalOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFolderId) return;
    const title = sanitizeText(lessonTitle, 140);
    if (!title) return;
    if (!editingLesson && !lessonPdfFile) {
      onNotify('error', t.selectPdfFile);
      return;
    }

    setLessonSaving(true);
    setLessonProgress(0);

    try {
      let pdfUrl = editingLesson?.pdf_url || '';
      let fileName = editingLesson?.file_name || '';
      let fileSize = editingLesson?.file_size || 0;

      if (lessonPdfFile) {
        pdfUrl = await uploadToStorageWithProgress({
          bucket: 'lessons',
          folderPrefix: selectedFolderId,
          file: lessonPdfFile,
          fallbackExt: 'pdf',
          onProgress: setLessonProgress,
        });
        fileName = lessonPdfFile.name;
        fileSize = lessonPdfFile.size;
      }

      if (editingLesson) {
        const {error} = await supabase
          .from('lessons')
          .update({
            title,
            description: sanitizeText(lessonDesc, 500),
            pdf_url: pdfUrl,
            file_name: fileName,
            file_size: fileSize,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingLesson.id);
        if (error) throw error;
      } else {
        const {error} = await supabase.from('lessons').insert({
          folder_id: selectedFolderId,
          title,
          description: sanitizeText(lessonDesc, 500),
          pdf_url: pdfUrl,
          file_name: fileName,
          file_size: fileSize,
          sort_order: folderLessons.length,
          created_by: currentUser.id,
        });
        if (error) throw error;
        dispatchServerPush({type: 'lesson'});
      }

      await onRefresh();
      setLessonModalOpen(false);
      onNotify('success', t.save);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save lesson');
    } finally {
      setLessonSaving(false);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    try {
      const {error} = await supabase.from('lessons').delete().eq('id', lessonId);
      if (error) throw error;
      await onRefresh();
      onNotify('success', t.delete);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete lesson');
    }
  };

  const reorderLessons = async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= folderLessons.length) return;
    const copy = folderLessons.slice();
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);

    try {
      await Promise.all(
        copy.map((lesson, idx) =>
          supabase.from('lessons').update({sort_order: idx}).eq('id', lesson.id),
        ),
      );
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Reorder failed');
    }
  };

  return (
    <div className="space-y-6">
      {!activeFolder ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#171717] dark:text-white">
                {t.tabLessonsManager}
              </h1>
              <p className="mt-1 text-sm text-[#777777] dark:text-[#A3A3A3]">
                {t.reorderHint}
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateFolder}
              className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
            >
              <FolderPlus className="h-4 w-4" />
              <span>{t.createFolder}</span>
            </button>
          </div>

          {orderedFolders.length === 0 ? (
            <EmptyState
              title={t.noFoldersTitle}
              description={t.noFoldersDesc}
              action={
                <button
                  type="button"
                  onClick={openCreateFolder}
                  className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold"
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>{t.createFolder}</span>
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {orderedFolders.map((folder, index) => {
                const count = lessons.filter((l) => l.folder_id === folder.id).length;
                return (
                  <div
                    key={folder.id}
                    draggable
                    onDragStart={() => setDragFolderId(folder.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (!dragFolderId || dragFolderId === folder.id) return;
                      const fromIdx = orderedFolders.findIndex((f) => f.id === dragFolderId);
                      reorderFolders(fromIdx, index);
                      setDragFolderId(null);
                    }}
                    className="glass-card rounded-3xl overflow-hidden flex flex-col justify-between group"
                  >
                    <div
                      onClick={() => setSelectedFolderId(folder.id)}
                      className="cursor-pointer"
                    >
                      <div className="aspect-[4/3] relative overflow-hidden bg-[#F7F7F7] dark:bg-[#090909]">
                        <SafeCoverImage
                          src={folder.cover_url}
                          alt={folder.title}
                          fallbackIndex={index}
                        />
                        <div className="absolute top-3 start-3 h-9 w-9 rounded-xl bg-black/70 backdrop-blur text-[#F5D900] flex items-center justify-center">
                          <GripVertical className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="text-base font-bold text-[#171717] dark:text-white group-hover:text-[#B89B00] dark:group-hover:text-[#F5D900] transition-colors">
                          {folder.title}
                        </h3>
                        <p className="mt-1 text-xs font-mono text-[#777777] dark:text-[#A3A3A3] tabular-nums">
                          {count} {t.lessonsCount}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-3 pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => reorderFolders(index, index - 1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 transition-colors"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={index === orderedFolders.length - 1}
                          onClick={() => reorderFolders(index, index + 1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 transition-colors"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditFolder(folder)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-[#B89B00] dark:hover:text-[#F5D900] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                          aria-label={t.rename}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFolder(folder.id)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] dark:text-[#A3A3A3] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                          aria-label={t.delete}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Clean Non-Overlapping Folder Header */}
          <div className="glass-toolbar rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setSelectedFolderId(null)}
                className="liquid-btn liquid-btn-glass min-h-[42px] inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                <span>{t.backToFolders}</span>
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-xl font-extrabold text-[#171717] dark:text-white truncate">
                  {activeFolder.title}
                </h2>
                <p className="text-xs text-[#777777] dark:text-[#A3A3A3] truncate mt-0.5">
                  {t.reorderHint}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openCreateLesson}
              className="liquid-btn liquid-btn-primary w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>{t.uploadLessonPdf}</span>
            </button>
          </div>

          {folderLessons.length === 0 ? (
            <EmptyState
              title={t.noLessonsTitle}
              description={t.noLessonsDesc}
              action={
                <button
                  type="button"
                  onClick={openCreateLesson}
                  className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold"
                >
                  <Upload className="h-4 w-4" />
                  <span>{t.uploadLessonPdf}</span>
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {folderLessons.map((lesson, idx) => (
                <PdfLessonBookCard
                  key={lesson.id}
                  lesson={lesson}
                  index={idx}
                  t={t}
                  draggable
                  showDragGrip
                  onDragStart={() => setDragLessonId(lesson.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!dragLessonId || dragLessonId === lesson.id) return;
                    const fromIdx = folderLessons.findIndex((l) => l.id === dragLessonId);
                    reorderLessons(fromIdx, idx);
                    setDragLessonId(null);
                  }}
                  onReadBook={() => setPreviewLesson(lesson)}
                  teacherActions={{
                    canMoveUp: idx > 0,
                    canMoveDown: idx < folderLessons.length - 1,
                    onMoveUp: () => reorderLessons(idx, idx - 1),
                    onMoveDown: () => reorderLessons(idx, idx + 1),
                    onEdit: () => openEditLesson(lesson),
                    onDelete: () => handleDeleteLesson(lesson.id),
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Folder Create/Edit Modal */}
      <AnimatePresence>
        {folderModalOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => !folderSaving && setFolderModalOpen(false)}
          >
            <motion.form
              initial={{opacity: 0, y: 12, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.98}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveFolder}
              className="ds-popover w-full max-w-md rounded-3xl p-6 space-y-4"
            >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#171717] dark:text-white">
                {editingFolder ? t.editFolder : t.createFolder}
              </h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                aria-label={t.close}
                className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1.5">
                {t.folderTitleLabel}
              </label>
              <input
                type="text"
                required
                value={folderTitle}
                onChange={(e) => setFolderTitle(e.target.value)}
                className="ds-input w-full min-h-[44px] rounded-xl px-4 text-base sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1.5">
                {t.folderDescLabel}
              </label>
              <textarea
                rows={3}
                value={folderDesc}
                onChange={(e) => setFolderDesc(e.target.value)}
                className="ds-input w-full rounded-xl p-3 text-base sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1.5">
                {t.coverImageLabel}
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFolderCoverFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[#777777] dark:text-[#A3A3A3] file:me-3 file:rounded-lg file:border-0 file:bg-[#E6C200]/20 dark:file:bg-[#F5D900]/16 file:px-3 file:py-2 file:min-h-[40px] file:text-xs file:font-bold file:text-[#171717] dark:file:text-[#F5D900]"
              />
            </div>

            {folderSaving && folderProgress > 0 && (
              <div className="space-y-1.5">
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#E6C200] dark:bg-[#F5D900] transition-all duration-150"
                    style={{width: `${folderProgress}%`}}
                  />
                </div>
                <p className="text-xs font-mono font-bold text-[#B89B00] dark:text-[#F5D900] tabular-nums">
                  {folderProgress}%
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="liquid-btn liquid-btn-glass min-h-[42px] rounded-xl px-4 text-xs font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={folderSaving}
                className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-bold disabled:opacity-60"
              >
                {folderSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t.save}</span>
              </button>
            </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lesson PDF Upload/Edit Modal */}
      <AnimatePresence>
        {lessonModalOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => !lessonSaving && setLessonModalOpen(false)}
          >
            <motion.form
              initial={{opacity: 0, y: 12, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.98}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveLesson}
              className="ds-popover w-full max-w-md rounded-3xl p-6 space-y-4"
            >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#171717] dark:text-white">
                {editingLesson ? t.rename : t.uploadLessonPdf}
              </h3>
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                aria-label={t.close}
                className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1.5">
                {t.lessonTitleLabel}
              </label>
              <input
                type="text"
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                className="ds-input w-full min-h-[44px] rounded-xl px-4 text-base sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1.5">
                {t.lessonDescLabel}
              </label>
              <textarea
                rows={2}
                value={lessonDesc}
                onChange={(e) => setLessonDesc(e.target.value)}
                className="ds-input w-full rounded-xl p-3 text-base sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-white/80 mb-1.5">
                {t.selectPdfFile}
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                required={!editingLesson}
                onChange={(e) => setLessonPdfFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[#777777] dark:text-[#A3A3A3] file:me-3 file:rounded-lg file:border-0 file:bg-[#E6C200]/20 dark:file:bg-[#F5D900]/16 file:px-3 file:py-2 file:min-h-[40px] file:text-xs file:font-bold file:text-[#171717] dark:file:text-[#F5D900]"
              />
            </div>

            {lessonSaving && (
              <div className="space-y-1.5">
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#E6C200] dark:bg-[#F5D900] transition-all duration-150"
                    style={{width: `${lessonProgress}%`}}
                  />
                </div>
                <p className="text-xs font-mono font-bold text-[#B89B00] dark:text-[#F5D900] tabular-nums">
                  {t.uploading} {lessonProgress}%
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                className="liquid-btn liquid-btn-glass min-h-[42px] rounded-xl px-4 text-xs font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={lessonSaving}
                className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-bold disabled:opacity-60"
              >
                {lessonSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t.save}</span>
              </button>
            </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Teacher Lesson PDF E-Book Preview Modal */}
      <AnimatePresence>
        {previewLesson && sanitizePdfUrl(previewLesson.pdf_url) && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-5"
            onClick={() => setPreviewLesson(null)}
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
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#171717] dark:text-white truncate">
                    {previewLesson.title}
                  </h3>
                  <p className="text-xs font-mono text-[#777777] dark:text-[#A3A3A3] truncate">
                    {formatBytes(previewLesson.file_size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewLesson(null)}
                  className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl shrink-0 cursor-pointer"
                  aria-label={t.close}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <PdfLessonViewer
                pdfUrl={previewLesson.pdf_url}
                title={previewLesson.title}
                fileName={previewLesson.file_name}
                t={t}
                heightClassName="min-h-[400px] h-[66vh] sm:h-[74vh]"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
