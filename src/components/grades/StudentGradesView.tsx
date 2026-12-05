import React, {useEffect, useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {Award, Download, ExternalLink, FileText, Lock, Users} from 'lucide-react';
import type {GradeCategory, GradeRecord} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {formatBytes, sanitizeHttpUrl} from '../../lib/sanitize';
import {CardGridSkeleton, EmptyState} from '../ui/EmptyState';

interface StudentGradesViewProps {
  grades: GradeRecord[];
  loading: boolean;
  selectedGradeId: string | null;
  onSelectGrade: (gradeId: string) => void;
  t: TranslationDict;
}

type CategoryFilter = 'all' | GradeCategory;

export const StudentGradesView: React.FC<StudentGradesViewProps> = ({
  grades,
  loading,
  selectedGradeId,
  onSelectGrade,
  t,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');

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
    if (filter === 'all') return grades;
    return grades.filter((g) => g.category === filter);
  }, [grades, filter]);

  const activeGrade = useMemo(() => {
    if (filteredGrades.length === 0) return null;
    return filteredGrades.find((g) => g.id === selectedGradeId) || filteredGrades[0];
  }, [filteredGrades, selectedGradeId]);

  useEffect(() => {
    if (activeGrade && activeGrade.id !== selectedGradeId) {
      onSelectGrade(activeGrade.id);
    }
  }, [activeGrade, selectedGradeId, onSelectGrade]);

  const filterTabs: {id: CategoryFilter; label: string}[] = [
    {id: 'all', label: t.gradeAllFilter},
    {id: 'exam', label: t.gradeCategoryExam},
    {id: 'quiz', label: t.gradeCategoryQuiz},
    {id: 'homework', label: t.gradeCategoryHomework},
    {id: 'project', label: t.gradeCategoryProject},
  ];

  const safePdfUrl = activeGrade ? sanitizeHttpUrl(activeGrade.pdf_url) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/14 border border-[#E6C200]/40 dark:border-[#F5D900]/35 text-[#B89B00] dark:text-[#F5D900] flex items-center justify-center shrink-0">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717] dark:text-white tracking-tight">
              {t.gradesTitle}
            </h1>
            <p className="text-sm text-[#777777] dark:text-[#A3A3A3] mt-0.5">{t.gradesSubtitle}</p>
          </div>
        </div>

        <div className="liquid-segmented rounded-2xl p-1 inline-flex flex-wrap gap-1 self-start sm:self-auto">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#171717] dark:text-white'
                    : 'text-[#777777] dark:text-[#A3A3A3] hover:text-[#171717] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="studentGradeCategoryFilter"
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

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : filteredGrades.length === 0 ? (
        <EmptyState title={t.noGradesTitle} description={t.noGradesDesc} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Grade PDF List */}
          <div className="lg:col-span-5 glass-surface rounded-3xl p-3 space-y-2 max-h-[680px] overflow-y-auto">
            {filteredGrades.map((grade) => {
              const active = activeGrade?.id === grade.id;
              const isPersonal = Boolean(grade.student_id);
              const dateStr = new Date(grade.created_at).toLocaleDateString();

              return (
                <button
                  key={grade.id}
                  type="button"
                  onClick={() => onSelectGrade(grade.id)}
                  className={`relative w-full min-h-[68px] text-start rounded-2xl p-4 transition-all duration-150 ${
                    active
                      ? 'text-[#171717] dark:text-white'
                      : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04] text-[#171717] dark:text-[#A3A3A3]'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="activeStudentGradeCard"
                      transition={{type: 'spring', stiffness: 380, damping: 30}}
                      className="absolute inset-0 rounded-2xl liquid-nav-active"
                    />
                  )}
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909]'
                            : 'bg-black/5 dark:bg-white/[0.06] text-[#777777] dark:text-[#A3A3A3]'
                        }`}
                      >
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate text-[#171717] dark:text-white">
                          {grade.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#777777] dark:text-[#A3A3A3]">
                          <span className="font-semibold text-[#B89B00] dark:text-[#F5D900]">
                            {getCategoryLabel(grade.category)}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            {isPersonal ? (
                              <>
                                <Lock className="h-3 w-3 text-[#B89B00] dark:text-[#F5D900]" />
                                {t.gradePersonalLabel}
                              </>
                            ) : (
                              <>
                                <Users className="h-3 w-3" />
                                {t.gradeSharedLabel}
                              </>
                            )}
                          </span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{formatBytes(grade.file_size)}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{dateStr}</span>
                        </div>
                      </div>
                    </div>

                    {grade.score_label && (
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 bg-[#E6C200]/18 dark:bg-[#F5D900]/16 font-mono text-xs font-extrabold text-[#171717] dark:text-[#F5D900] tabular-nums shrink-0">
                        {grade.score_label}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Inline PDF Preview Pane */}
          <div className="lg:col-span-7 glass-surface rounded-3xl overflow-hidden flex flex-col min-h-[540px]">
            {activeGrade && safePdfUrl ? (
              <>
                <div className="p-4 sm:p-5 border-b border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFFFF] dark:bg-[#171717]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-base sm:text-lg font-extrabold text-[#171717] dark:text-white truncate">
                        {activeGrade.title}
                      </h2>
                      {activeGrade.score_label && (
                        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 bg-[#E6C200]/18 dark:bg-[#F5D900]/16 font-mono text-xs font-extrabold text-[#171717] dark:text-[#F5D900] tabular-nums">
                          {activeGrade.score_label}
                        </span>
                      )}
                    </div>
                    {activeGrade.notes && (
                      <p className="text-xs text-[#777777] dark:text-[#A3A3A3] mt-1 line-clamp-2">
                        {activeGrade.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={safePdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="liquid-btn liquid-btn-glass min-h-[42px] inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{t.openInNewTab}</span>
                    </a>
                    <a
                      href={safePdfUrl}
                      download={activeGrade.file_name || `${activeGrade.title}.pdf`}
                      className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{t.downloadPdf}</span>
                    </a>
                  </div>
                </div>

                <div className="flex-1 bg-[#FFFFFF] dark:bg-[#090909]">
                  <iframe
                    key={activeGrade.id}
                    src={safePdfUrl}
                    title={activeGrade.title}
                    className="w-full h-[540px] lg:h-[620px] border-0 bg-white"
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-[#777777] dark:text-[#A3A3A3]">
                <Award className="h-10 w-10 mb-3 text-[#E6C200] dark:text-[#F5D900]" />
                <p className="text-sm font-medium">{t.selectLessonPrompt}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
