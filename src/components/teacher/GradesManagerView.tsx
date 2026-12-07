import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Award,
  BookOpen,
  FileText,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {GradeCategory, GradeRecord, Profile} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {supabase, uploadToStorageWithProgress} from '../../lib/supabase';
import {dispatchServerPush} from '../../lib/pushClient';
import {formatBytes, sanitizePdfUrl, sanitizeText} from '../../lib/sanitize';
import {EmptyState} from '../ui/EmptyState';
import {PdfLessonViewer} from '../lessons/PdfLessonViewer';

interface GradesManagerViewProps {
  currentUser: Profile;
  grades: GradeRecord[];
  profiles: Profile[];
  onRefresh: () => Promise<void>;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type CategoryFilter = 'all' | GradeCategory;

export const GradesManagerView: React.FC<GradesManagerViewProps> = ({
  currentUser,
  grades,
  profiles,
  onRefresh,
  t,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<GradeRecord | null>(null);
  const [previewGrade, setPreviewGrade] = useState<GradeRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GradeCategory>('exam');
  const [targetStudentId, setTargetStudentId] = useState<string>('');
  const [scoreLabel, setScoreLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  const students = useMemo(
    () =>
      profiles
        .filter((p) => p.role === 'student')
        .sort((a, b) => a.display_name.localeCompare(b.display_name)),
    [profiles],
  );

  const studentById = useMemo(() => {
    const map = new Map<string, Profile>();
    profiles.forEach((p) => map.set(p.id, p));
    return map;
  }, [profiles]);

  const getCategoryLabel = (cat: GradeCategory): string => {
    switch (cat) {
      case 'exam':
        return t.gradeCategoryExam;
      case 'quiz':
        return t.gradeCategoryQuiz;
      case 'homework':
        return t.gradeCategoryHomework;
      case 'project':
        return t.gradeCategoryProject;
    }
  };

  const filteredGrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grades.filter((g) => {
      if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      if (!q) return true;
      const targetProfile = g.student_id ? studentById.get(g.student_id) : null;
      return (
        g.title.toLowerCase().includes(q) ||
        g.score_label.toLowerCase().includes(q) ||
        g.notes.toLowerCase().includes(q) ||
        (targetProfile?.display_name.toLowerCase().includes(q) ?? false) ||
        (targetProfile?.username.toLowerCase().includes(q) ?? false)
      );
    });
  }, [grades, categoryFilter, search, studentById]);

  const openCreateModal = () => {
    setEditingGrade(null);
    setTitle('');
    setCategory('exam');
    setTargetStudentId('');
    setScoreLabel('');
    setNotes('');
    setPdfFile(null);
    setUploadProgress(0);
    setModalOpen(true);
  };

  const openEditModal = (grade: GradeRecord) => {
    setEditingGrade(grade);
    setTitle(grade.title);
    setCategory(grade.category);
    setTargetStudentId(grade.student_id || '');
    setScoreLabel(grade.score_label || '');
    setNotes(grade.notes || '');
    setPdfFile(null);
    setUploadProgress(0);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(title, 180);
    if (!cleanTitle) return;

    if (!editingGrade && !pdfFile) {
      onNotify('error', t.selectPdfFile);
      return;
    }

    if (
      pdfFile &&
      pdfFile.type !== 'application/pdf' &&
      !pdfFile.name.toLowerCase().endsWith('.pdf')
    ) {
      onNotify('error', 'PDF only');
      return;
    }

    setSaving(true);
    try {
      let pdfUrl = editingGrade?.pdf_url || '';
      let fileName = editingGrade?.file_name || 'grades.pdf';
      let fileSize = editingGrade?.file_size || 0;

      if (pdfFile) {
        pdfUrl = await uploadToStorageWithProgress({
          bucket: 'grades',
          folderPrefix: targetStudentId || 'class',
          file: pdfFile,
          fallbackExt: 'pdf',
          onProgress: (pct) => setUploadProgress(pct),
        });
        fileName = sanitizeText(pdfFile.name, 160) || 'grades.pdf';
        fileSize = pdfFile.size;
      }

      const payload = {
        title: cleanTitle,
        category,
        student_id: targetStudentId || null,
        score_label: sanitizeText(scoreLabel, 80),
        notes: sanitizeText(notes, 1000),
        pdf_url: pdfUrl,
        file_name: fileName,
        file_size: fileSize,
        updated_at: new Date().toISOString(),
      };

      if (editingGrade) {
        const {error} = await supabase.from('grades').update(payload).eq('id', editingGrade.id);
        if (error) throw error;
      } else {
        const {error} = await supabase.from('grades').insert({
          ...payload,
          created_by: currentUser.id,
        });
        if (error) throw error;
        dispatchServerPush({type: 'grade'});
      }

      setModalOpen(false);
      await onRefresh();
      onNotify('success', t.save);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const {error} = await supabase.from('grades').delete().eq('id', id);
      if (error) throw error;
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('success', t.delete);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Error');
    }
  };

  const filterTabs: {id: CategoryFilter; label: string}[] = [
    {id: 'all', label: t.gradeAllFilter},
    {id: 'exam', label: t.gradeCategoryExam},
    {id: 'quiz', label: t.gradeCategoryQuiz},
    {id: 'homework', label: t.gradeCategoryHomework},
    {id: 'project', label: t.gradeCategoryProject},
  ];

  return (
    <div className="space-y-5 sm:space-y-6 pt-1 sm:pt-2 pb-6 sm:pb-4 min-w-0">
      {/* Page Header with Clean Clearance */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="h-11 w-11 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/40 dark:border-[#F5D900]/35 text-[#B89B00] dark:text-[#F5D900] flex items-center justify-center shrink-0">
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717] dark:text-white tracking-tight">
              {t.tabGradesManager}
            </h1>
            <p className="text-xs sm:text-sm text-[#777777] dark:text-[#A3A3A3] mt-0.5 leading-relaxed">
              {t.gradesManagerSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="liquid-btn liquid-btn-primary w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>{t.uploadGradePdf}</span>
        </button>
      </div>

      {/* Search & Horizontally Scrollable Category Filter Toolbar */}
      <div className="glass-toolbar rounded-3xl p-3 sm:p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative w-full lg:flex-1 lg:max-w-md min-w-0">
          <Search className="h-4 w-4 text-[#777777] dark:text-[#A3A3A3] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchUsersPlaceholder}
            className="ds-input w-full min-h-[42px] rounded-2xl ps-10 pe-4 text-base sm:text-sm"
          />
        </div>

        <div className="w-full lg:w-auto overflow-x-auto pb-0.5 lg:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="liquid-segmented rounded-2xl p-1 inline-flex items-center gap-1 flex-nowrap min-w-max">
            {filterTabs.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`relative min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#171717] dark:text-white'
                      : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="teacherGradeFilter"
                      transition={{type: 'spring', stiffness: 420, damping: 32}}
                      className="absolute inset-0 rounded-xl liquid-nav-active"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredGrades.length === 0 ? (
        <EmptyState
          title={t.noGradesTitle}
          description={t.noGradesDesc}
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>{t.uploadGradePdf}</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredGrades.map((grade) => {
            const targetStudent = grade.student_id ? studentById.get(grade.student_id) : null;
            const safeUrl = sanitizePdfUrl(grade.pdf_url);
            const dateStr = new Date(grade.created_at).toLocaleDateString();

            return (
              <article
                key={grade.id}
                className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 min-w-0"
              >
                <div className="space-y-3 min-w-0">
                  {/* Top Icon + Category / Score Summary */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-10 w-10 rounded-xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/35 dark:border-[#F5D900]/30 text-[#B89B00] dark:text-[#F5D900] flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-extrabold text-[#9A7B00] dark:text-[#F5D900] truncate">
                        {getCategoryLabel(grade.category)}
                      </span>
                      {grade.score_label && (
                        <>
                          <span className="text-[#777777] dark:text-[#A3A3A3]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-xs font-extrabold text-[#171717] dark:text-white tabular-nums whitespace-nowrap">
                            {grade.score_label}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Full-Width Leading Title (Never Squeezed Beside Icon) */}
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="text-base font-extrabold text-[#171717] dark:text-white leading-snug line-clamp-2">
                      {grade.title}
                    </h3>

                    {grade.notes && (
                      <p className="text-xs text-[#777777] dark:text-[#A3A3A3] line-clamp-2 leading-relaxed">
                        {grade.notes}
                      </p>
                    )}
                  </div>

                  {/* Clean Full-Width Metadata Line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#777777] dark:text-[#A3A3A3] leading-relaxed">
                    <span className="inline-flex items-center gap-1 min-w-0">
                      {targetStudent ? (
                        <>
                          <Lock className="h-3 w-3 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
                          <span className="truncate">
                            {targetStudent.display_name} (@{targetStudent.username})
                          </span>
                        </>
                      ) : (
                        <>
                          <Users className="h-3 w-3 shrink-0" />
                          <span className="truncate">{t.gradeTargetAll}</span>
                        </>
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      {formatBytes(grade.file_size)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums whitespace-nowrap">{dateStr}</span>
                  </div>
                </div>

                {/* Balanced Action Footer: Full Unclipped Open PDF + Crisp Edit / Delete Row */}
                <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08] space-y-2">
                  {safeUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewGrade(grade)}
                      className="liquid-btn liquid-btn-primary w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookOpen className="h-4 w-4 shrink-0" />
                      <span>{t.openInNewTab}</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(grade)}
                      className="liquid-btn liquid-btn-tint min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.rename}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(grade.id)}
                      aria-label={t.delete}
                      title={t.delete}
                      className="liquid-btn liquid-btn-danger min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.delete}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Upload / Edit Grade PDF Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={() => !saving && setModalOpen(false)}
          >
            <motion.form
              initial={{opacity: 0, y: 12, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.98}}
              transition={{duration: 0.18}}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSave}
              className="ds-popover w-full max-w-lg rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3">
                <h2 className="text-lg font-extrabold text-[#171717] dark:text-white">
                  {editingGrade ? t.editGradePdf : t.uploadGradePdf}
                </h2>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  aria-label={t.close}
                  className="ds-icon-btn min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#171717] dark:text-white/80 mb-1.5">
                    {t.gradeTitleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="ds-input w-full min-h-[44px] rounded-2xl px-4 text-base sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#171717] dark:text-white/80 mb-1.5">
                      {t.gradeCategoryLabel}
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as GradeCategory)}
                      className="ds-input w-full min-h-[44px] rounded-2xl px-3.5 text-base sm:text-sm"
                    >
                      <option value="exam">{t.gradeCategoryExam}</option>
                      <option value="quiz">{t.gradeCategoryQuiz}</option>
                      <option value="homework">{t.gradeCategoryHomework}</option>
                      <option value="project">{t.gradeCategoryProject}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#171717] dark:text-white/80 mb-1.5">
                      {t.gradeScoreLabel}
                    </label>
                    <input
                      type="text"
                      value={scoreLabel}
                      onChange={(e) => setScoreLabel(e.target.value)}
                      placeholder="18.5 / 20"
                      className="ds-input w-full min-h-[44px] rounded-2xl px-4 text-base sm:text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#171717] dark:text-white/80 mb-1.5">
                    {t.gradeTargetLabel}
                  </label>
                  <select
                    value={targetStudentId}
                    onChange={(e) => setTargetStudentId(e.target.value)}
                    className="ds-input w-full min-h-[44px] rounded-2xl px-3.5 text-base sm:text-sm"
                  >
                    <option value="">{t.gradeTargetAll}</option>
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.display_name} (@{st.username})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#171717] dark:text-white/80 mb-1.5">
                    {t.gradeNotesLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="ds-input w-full rounded-2xl px-4 py-2.5 text-base sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#171717] dark:text-white/80 mb-1.5">
                    {t.selectPdfFile} {editingGrade ? `(${editingGrade.file_name})` : '*'}
                  </label>
                  <label className="flex items-center justify-center gap-2.5 min-h-[54px] rounded-2xl border-2 border-dashed border-black/15 dark:border-white/15 hover:border-[#E6C200] dark:hover:border-[#F5D900] bg-[#F7F7F7] dark:bg-[#090909] px-4 cursor-pointer transition-colors">
                    <Upload className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
                    <span className="text-xs font-bold text-[#171717] dark:text-white/80 truncate">
                      {pdfFile ? `${pdfFile.name} (${formatBytes(pdfFile.size)})` : t.selectPdfFile}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="sr-only"
                      onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                {saving && uploadProgress > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[#777777] dark:text-[#A3A3A3]">{t.uploading}</span>
                      <span className="text-[#B89B00] dark:text-[#F5D900] font-bold tabular-nums">
                        {uploadProgress}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#E6C200] dark:bg-[#F5D900] transition-all duration-150"
                        style={{width: `${uploadProgress}%`}}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="liquid-btn liquid-btn-glass min-h-[44px] rounded-2xl px-4 py-2 text-sm font-bold"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="liquid-btn liquid-btn-primary min-h-[44px] rounded-2xl px-5 py-2 text-sm font-bold disabled:opacity-60"
                >
                  {saving ? t.saving : t.save}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={() => setConfirmDeleteId(null)}
          >
            <motion.div
              initial={{opacity: 0, scale: 0.97}}
              animate={{opacity: 1, scale: 1}}
              exit={{opacity: 0, scale: 0.97}}
              onClick={(e) => e.stopPropagation()}
              className="ds-popover w-full max-w-sm rounded-3xl p-6 space-y-4"
            >
              <p className="text-sm font-semibold text-[#171717] dark:text-white leading-relaxed">
                {t.confirmDelete}
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="liquid-btn liquid-btn-glass min-h-[42px] rounded-xl px-4 text-xs font-bold"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(confirmDeleteId)}
                  className="liquid-btn liquid-btn-danger min-h-[42px] rounded-xl px-4 text-xs font-bold"
                >
                  {t.delete}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Chrome-Safe In-App Grade Sheet PDF Viewer Modal */}
      <AnimatePresence>
        {previewGrade && sanitizePdfUrl(previewGrade.pdf_url) && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-5"
            onClick={() => setPreviewGrade(null)}
          >
            <motion.div
              initial={{opacity: 0, scale: 0.97, y: 10}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.97, y: 10}}
              transition={{duration: 0.18}}
              onClick={(e) => e.stopPropagation()}
              className="ds-popover w-full max-w-6xl rounded-3xl overflow-hidden flex flex-col max-h-[94vh]"
            >
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-black/10 dark:border-white/10">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-[#171717] dark:text-white truncate">
                      {previewGrade.title}
                    </h3>
                    {previewGrade.score_label && (
                      <span className="font-mono text-xs font-extrabold text-[#B89B00] dark:text-[#F5D900] tabular-nums">
                        · {previewGrade.score_label}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-[#777777] dark:text-[#A3A3A3] truncate mt-0.5">
                    {getCategoryLabel(previewGrade.category)} · {formatBytes(previewGrade.file_size)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewGrade(null)}
                  className="ds-icon-btn min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl shrink-0 cursor-pointer"
                  aria-label={t.close}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <PdfLessonViewer
                pdfUrl={previewGrade.pdf_url}
                title={previewGrade.title}
                fileName={previewGrade.file_name}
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
