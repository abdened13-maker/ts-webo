import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Award,
  ExternalLink,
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
import {formatBytes, sanitizeHttpUrl, sanitizeText} from '../../lib/sanitize';
import {EmptyState} from '../ui/EmptyState';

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[#d1fe17]/20 border border-[#d1fe17]/40 text-lime-700 dark:text-[#d1fe17] flex items-center justify-center shrink-0">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#111315] dark:text-[#f7f7f8] tracking-tight">
              {t.tabGradesManager}
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mt-0.5">
              {t.gradesManagerSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>{t.uploadGradePdf}</span>
        </button>
      </div>

      {/* Soft UI Filter & Search Toolbar */}
      <div className="glass-surface rounded-3xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchUsersPlaceholder}
            className="w-full min-h-[42px] rounded-2xl bg-slate-100/80 dark:bg-[#0b0d10] border border-slate-200/80 dark:border-white/10 ps-10 pe-4 text-sm text-[#111315] dark:text-[#f7f7f8] placeholder:text-slate-400 focus:outline-none focus:border-[#d1fe17]"
          />
        </div>

        <div className="liquid-segmented rounded-2xl p-1 inline-flex flex-wrap gap-1 self-start lg:self-auto">
          {filterTabs.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`relative min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#090a0d] dark:text-[#f7f7f8]'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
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
        <div className="space-y-3">
          {filteredGrades.map((grade) => {
            const targetStudent = grade.student_id ? studentById.get(grade.student_id) : null;
            const safeUrl = sanitizeHttpUrl(grade.pdf_url);
            const dateStr = new Date(grade.created_at).toLocaleDateString();

            return (
              <div
                key={grade.id}
                className="glass-surface rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="h-11 w-11 rounded-2xl bg-[#d1fe17]/15 border border-[#d1fe17]/30 text-lime-700 dark:text-[#d1fe17] flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#111315] dark:text-[#f7f7f8] truncate">
                        {grade.title}
                      </h3>
                      {grade.score_label && (
                        <span className="font-mono text-xs font-extrabold text-lime-800 dark:text-[#d1fe17] tabular-nums">
                          · {grade.score_label}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-zinc-400">
                      <span className="font-semibold text-lime-700 dark:text-[#d1fe17]">
                        {getCategoryLabel(grade.category)}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        {targetStudent ? (
                          <>
                            <Lock className="h-3 w-3 text-lime-700 dark:text-[#d1fe17]" />
                            {targetStudent.display_name} (@{targetStudent.username})
                          </>
                        ) : (
                          <>
                            <Users className="h-3 w-3" />
                            {t.gradeTargetAll}
                          </>
                        )}
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{formatBytes(grade.file_size)}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{dateStr}</span>
                    </div>
                    {grade.notes && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-zinc-400 line-clamp-1">
                        {grade.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="liquid-btn liquid-btn-glass min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{t.openInNewTab}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(grade)}
                    className="liquid-btn liquid-btn-tint min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{t.rename}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(grade.id)}
                    className="liquid-btn liquid-btn-danger min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.delete}</span>
                  </button>
                </div>
              </div>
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
              className="liquid-glass-panel w-full max-w-lg rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 pb-3">
                <h2 className="text-lg font-extrabold text-[#111315] dark:text-[#f7f7f8]">
                  {editingGrade ? t.editGradePdf : t.uploadGradePdf}
                </h2>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="liquid-btn liquid-btn-glass min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                    {t.gradeTitleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-slate-100/90 dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-4 text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#d1fe17]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                      {t.gradeCategoryLabel}
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as GradeCategory)}
                      className="w-full min-h-[44px] rounded-2xl bg-slate-100/90 dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#d1fe17]"
                    >
                      <option value="exam">{t.gradeCategoryExam}</option>
                      <option value="quiz">{t.gradeCategoryQuiz}</option>
                      <option value="homework">{t.gradeCategoryHomework}</option>
                      <option value="project">{t.gradeCategoryProject}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                      {t.gradeScoreLabel}
                    </label>
                    <input
                      type="text"
                      value={scoreLabel}
                      onChange={(e) => setScoreLabel(e.target.value)}
                      placeholder="18.5 / 20"
                      className="w-full min-h-[44px] rounded-2xl bg-slate-100/90 dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-4 text-sm font-mono text-[#111315] dark:text-white focus:outline-none focus:border-[#d1fe17]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                    {t.gradeTargetLabel}
                  </label>
                  <select
                    value={targetStudentId}
                    onChange={(e) => setTargetStudentId(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl bg-slate-100/90 dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#d1fe17]"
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
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                    {t.gradeNotesLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-2xl bg-slate-100/90 dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#d1fe17]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                    {t.selectPdfFile} {editingGrade ? `(${editingGrade.file_name})` : '*'}
                  </label>
                  <label className="flex items-center justify-center gap-2.5 min-h-[54px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/15 hover:border-[#d1fe17] bg-slate-50/70 dark:bg-[#0b0d10] px-4 cursor-pointer transition-colors">
                    <Upload className="h-4 w-4 text-lime-700 dark:text-[#d1fe17] shrink-0" />
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 truncate">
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
                      <span className="text-slate-500 dark:text-zinc-400">{t.uploading}</span>
                      <span className="text-lime-700 dark:text-[#d1fe17] tabular-nums">
                        {uploadProgress}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#d1fe17] transition-all duration-150"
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
              className="liquid-glass-panel w-full max-w-sm rounded-3xl p-6 space-y-4"
            >
              <p className="text-sm font-semibold text-[#111315] dark:text-[#f7f7f8] leading-relaxed">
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
    </div>
  );
};
