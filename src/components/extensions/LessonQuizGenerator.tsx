import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import type {Language, Lesson} from '../../types';
import {supabase} from '../../lib/supabase';
import {
  synthesizeQuizBatch,
  type QuizOptionKey,
  type QuizQuestion,
} from '../../lib/quizSynthesizer';

interface LessonQuizGeneratorProps {
  userId: string;
  uiLanguage: Language;
  lessons?: Lesson[];
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const IOS_SPRING = {type: 'spring' as const, stiffness: 420, damping: 30, mass: 0.85};
const OPTION_KEYS: QuizOptionKey[] = ['A', 'B', 'C'];

const DEFAULT_SAMPLE_TOPICS: Record<Language, string[]> = {
  ar: ['HTML5 و الدلالات', 'CSS Flexbox و Grid', 'JavaScript Async & Fetch', 'React State & Hooks', 'REST APIs & JSON'],
  en: ['HTML5 Semantics', 'CSS Flexbox & Grid', 'JavaScript Async & Fetch', 'React State & Hooks', 'REST APIs & JSON'],
  fr: ['HTML5 Sémantique', 'CSS Flexbox & Grid', 'JavaScript Async & Fetch', 'React State & Hooks', 'API REST & JSON'],
};

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    lessonLabel: string;
    lessonPlaceholder: string;
    quickLessonsLabel: string;
    generateBtn: string;
    regenerateBtn: string;
    generatingBtn: string;
    answeredCountLabel: string;
    revealBtn: string;
    answerAllHint: string;
    scoreLabel: string;
    questionPrefix: string;
    correctBadge: string;
    wrongBadge: string;
    unansweredNote: string;
    explanationLabel: string;
    batchLabel: string;
    emptyInputErr: string;
    statusGreat: string;
    statusGood: string;
    statusTryAgain: string;
    langLabel: string;
  }
> = {
  ar: {
    title: 'مولّد اختبارات سريعة من الدرس',
    subtitle:
      'أدخل اسم أي درس أو اختر من دروس المنصة لتوليد 5 أسئلة متجددة بخيارات (A / B / C) دون تكرار مع تصحيح فوري.',
    lessonLabel: 'اسم الدرس',
    lessonPlaceholder: 'مثال: CSS Flexbox أو JavaScript Fetch API أو React Hooks...',
    quickLessonsLabel: 'اختر درساً سريعاً',
    generateBtn: 'توليد 5 أسئلة',
    regenerateBtn: 'توليد 5 أسئلة جديدة',
    generatingBtn: 'جاري توليد 5 أسئلة...',
    answeredCountLabel: 'تمت الإجابة',
    revealBtn: 'استظهار النتيجة',
    answerAllHint: 'أجب عن جميع الأسئلة الخمسة أولاً لاستظهار النتيجة الكاملة.',
    scoreLabel: 'النتيجة النهائية',
    questionPrefix: 'السؤال',
    correctBadge: 'إجابة صحيحة',
    wrongBadge: 'إجابة خاطئة',
    unansweredNote: 'لم يتم اختيار إجابة',
    explanationLabel: 'التوضيح',
    batchLabel: 'الدفعة',
    emptyInputErr: 'يرجى كتابة اسم الدرس أو اختياره أولاً.',
    statusGreat: 'ممتاز! إتقان رائع لمفاهيم الدرس.',
    statusGood: 'جيد جداً! راجع الملاحظات الحمراء لتثبيت الفهم.',
    statusTryAgain: 'بداية جيدة — راجع الشرح وولّد 5 أسئلة جديدة للتدرب أكثر!',
    langLabel: 'لغة الأسئلة',
  },
  en: {
    title: 'Instant 5-Question Lesson Quiz Generator',
    subtitle:
      'Enter any lesson title or pick from TS Webo lessons to generate 5 non-repeating A / B / C questions with instant green/red review.',
    lessonLabel: 'Lesson Title',
    lessonPlaceholder: 'e.g. CSS Flexbox, JavaScript Fetch API, React Hooks...',
    quickLessonsLabel: 'Quick lesson picks',
    generateBtn: 'Generate 5 Questions',
    regenerateBtn: 'Generate 5 New Questions',
    generatingBtn: 'Generating 5 questions...',
    answeredCountLabel: 'Answered',
    revealBtn: 'Show Result',
    answerAllHint: 'Answer all 5 questions to reveal your final score and review.',
    scoreLabel: 'Final Score',
    questionPrefix: 'Question',
    correctBadge: 'Correct',
    wrongBadge: 'Incorrect',
    unansweredNote: 'No option selected',
    explanationLabel: 'Explanation',
    batchLabel: 'Set',
    emptyInputErr: 'Please enter or select a lesson title first.',
    statusGreat: 'Excellent! Strong mastery of this lesson.',
    statusGood: 'Great job! Review the highlighted notes to sharpen every detail.',
    statusTryAgain: 'Good start — check the explanations and generate 5 fresh questions!',
    langLabel: 'Quiz Language',
  },
  fr: {
    title: 'Générateur Express de Quiz (5 Questions)',
    subtitle:
      'Saisissez n’importe quel titre de leçon ou choisissez un cours pour obtenir 5 questions inédites (A / B / C) avec correction immédiate.',
    lessonLabel: 'Nom de la leçon',
    lessonPlaceholder: 'Ex : CSS Flexbox, JavaScript Fetch API, React Hooks...',
    quickLessonsLabel: 'Leçons suggérées',
    generateBtn: 'Générer 5 questions',
    regenerateBtn: 'Générer 5 nouvelles questions',
    generatingBtn: 'Génération des 5 questions...',
    answeredCountLabel: 'Réponses',
    revealBtn: 'Afficher le résultat',
    answerAllHint: 'Répondez aux 5 questions pour afficher la note et la correction.',
    scoreLabel: 'Note finale',
    questionPrefix: 'Question',
    correctBadge: 'Bonne réponse',
    wrongBadge: 'Réponse incorrecte',
    unansweredNote: 'Aucune option sélectionnée',
    explanationLabel: 'Explication',
    batchLabel: 'Série',
    emptyInputErr: 'Veuillez saisir ou sélectionner un nom de leçon.',
    statusGreat: 'Excellent ! Très bonne maîtrise de la leçon.',
    statusGood: 'Très bien ! Consultez les explications pour parfaire vos acquis.',
    statusTryAgain: 'Bon début — relisez les explications et générez 5 nouvelles questions !',
    langLabel: 'Langue du quiz',
  },
};

export const LessonQuizGenerator: React.FC<LessonQuizGeneratorProps> = ({
  userId,
  uiLanguage,
  lessons = [],
  onNotify,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [quizLang, setQuizLang] = useState<Language>(uiLanguage);
  const [lessonInput, setLessonInput] = useState<string>('');
  const [activeLessonTitle, setActiveLessonTitle] = useState<string>('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, QuizOptionKey>>({});
  const [revealed, setRevealed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [batchCount, setBatchCount] = useState(0);

  const seenStorageKey = `tswebo_quiz_seen_${userId}`;

  const [seenHistory, setSeenHistory] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem(seenStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    setQuizLang(uiLanguage);
  }, [uiLanguage]);

  const c = COPY[quizLang];
  const quizDir = quizLang === 'ar' ? 'rtl' : 'ltr';

  const quickTopicSuggestions = useMemo(() => {
    const lessonTitles = lessons
      .map((l) => l.title.trim())
      .filter(Boolean)
      .slice(0, 8);
    if (lessonTitles.length > 0) return lessonTitles;
    return DEFAULT_SAMPLE_TOPICS[quizLang];
  }, [lessons, quizLang]);

  const matchedLessonDesc = useMemo(() => {
    const clean = lessonInput.trim().toLowerCase();
    if (!clean) return '';
    const match = lessons.find((l) => l.title.trim().toLowerCase() === clean);
    return match?.description?.trim() || '';
  }, [lessonInput, lessons]);

  const persistSeenQuestions = useCallback(
    (topicKey: string, newQuestions: QuizQuestion[]) => {
      const normalizedKey = topicKey.trim().toLowerCase() || 'default';
      setSeenHistory((prev) => {
        const existing = prev[normalizedKey] || [];
        const updatedList = [...existing, ...newQuestions.map((q) => q.question)].slice(-80);
        const next = {...prev, [normalizedKey]: updatedList};
        try {
          localStorage.setItem(seenStorageKey, JSON.stringify(next));
        } catch {
          // ignore storage quota limits
        }
        return next;
      });
    },
    [seenStorageKey],
  );

  const handleGenerateQuiz = async (overrideTitle?: string) => {
    const targetTitle = (overrideTitle ?? lessonInput).trim();
    if (!targetTitle) {
      onNotify('error', c.emptyInputErr);
      return;
    }
    if (generating) return;

    if (overrideTitle) {
      setLessonInput(targetTitle);
    }

    const topicKey = targetTitle.toLowerCase();
    const priorSeen = seenHistory[topicKey] || [];
    const nextBatchIndex = batchCount + 1;

    setGenerating(true);
    setRevealed(false);
    setAnswers({});

    let generatedQuestions: QuizQuestion[] | null = null;

    try {
      const {data: sessionData} = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (accessToken) {
        const resp = await fetch('/api/extensions/generate-quiz', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            lessonTitle: targetTitle,
            lessonDescription: matchedLessonDesc,
            language: quizLang,
            seenQuestions: priorSeen.slice(-35),
            batchIndex: nextBatchIndex,
          }),
        });

        if (resp.ok) {
          const payload = (await resp.json().catch(() => ({}))) as {
            questions?: QuizQuestion[];
          };
          if (Array.isArray(payload.questions) && payload.questions.length === 5) {
            generatedQuestions = payload.questions;
          }
        }
      }
    } catch {
      // Seamless programmatic fallback below
    }

    if (!generatedQuestions) {
      generatedQuestions = synthesizeQuizBatch({
        lessonTitle: targetTitle,
        language: quizLang,
        seenQuestions: priorSeen,
        batchIndex: nextBatchIndex,
      });
    }

    setQuestions(generatedQuestions);
    setActiveLessonTitle(targetTitle);
    setBatchCount(nextBatchIndex);
    persistSeenQuestions(topicKey, generatedQuestions);
    setGenerating(false);
  };

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id])).length,
    [answers, questions],
  );

  const allAnswered = questions.length === 5 && answeredCount === 5;

  const scoreCount = useMemo(() => {
    if (!revealed) return 0;
    return questions.reduce(
      (acc, q) => (answers[q.id] === q.correctOption ? acc + 1 : acc),
      0,
    );
  }, [answers, questions, revealed]);

  const scorePercent = questions.length > 0 ? Math.round((scoreCount / questions.length) * 100) : 0;

  const resultMessage =
    scoreCount >= 4 ? c.statusGreat : scoreCount >= 3 ? c.statusGood : c.statusTryAgain;

  return (
    <div dir={quizDir} className="space-y-5">
      {/* Topic Input & Generator Control Deck */}
      <div className="glass-toolbar rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#B45309] dark:text-[#F5D900] flex items-center justify-center shrink-0">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#171717] dark:text-white tracking-tight">
                {c.title}
              </h2>
            </div>
            <p className="mt-1.5 text-xs sm:text-sm text-[#5C5C66] dark:text-[#A4A4B0] leading-relaxed max-w-3xl">
              {c.subtitle}
            </p>
          </div>

          {/* Language Switcher */}
          <div className="inline-flex items-center gap-1 rounded-2xl bg-black/[0.06] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] p-1 shrink-0">
            {(['ar', 'fr', 'en'] as Language[]).map((langCode) => {
              const active = quizLang === langCode;
              return (
                <button
                  key={langCode}
                  type="button"
                  onClick={() => setQuizLang(langCode)}
                  className={`min-h-[32px] px-2.5 rounded-xl text-xs font-extrabold uppercase transition-all active:scale-95 cursor-pointer ${
                    active
                      ? 'bg-[#E6C200] dark:bg-[#F5D900] text-[#171717] dark:text-[#090909] shadow-sm'
                      : 'text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {langCode}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lesson Name Input + Generate Action */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleGenerateQuiz();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1 min-w-0 space-y-1.5">
            <label
              htmlFor="tswebo-quiz-lesson-input"
              className="block text-xs font-bold text-[#5C5C66] dark:text-[#D4D4D8]"
            >
              {c.lessonLabel}
            </label>
            <div className="relative">
              <BookOpen className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-[#B89B00] dark:text-[#F5D900]" />
              <input
                id="tswebo-quiz-lesson-input"
                type="text"
                dir="auto"
                value={lessonInput}
                onChange={(e) => setLessonInput(e.target.value)}
                placeholder={c.lessonPlaceholder}
                className="ds-input w-full ps-10 pe-4 py-2.5 text-sm font-medium rounded-2xl"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            disabled={generating}
            whileTap={prefersReducedMotion ? undefined : {scale: 0.97}}
            className="liquid-btn liquid-btn-primary min-h-[46px] px-5 py-2.5 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span>{c.generatingBtn}</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 shrink-0" />
                <span>{questions.length > 0 && activeLessonTitle === lessonInput.trim() ? c.regenerateBtn : c.generateBtn}</span>
              </>
            )}
          </motion.button>
        </form>

        {/* Quick-Pick TS Webo Lessons */}
        <div className="space-y-2">
          <span className="block text-[11px] font-bold text-[#5C5C66] dark:text-[#A4A4B0]">
            {c.quickLessonsLabel}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {quickTopicSuggestions.map((topic) => {
              const selected = lessonInput.trim().toLowerCase() === topic.toLowerCase();
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setLessonInput(topic)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-all active:scale-[0.97] cursor-pointer ${
                    selected
                      ? 'bg-[#E6C200]/18 dark:bg-[#F5D900]/16 border-[#E6C200] dark:border-[#F5D900] text-[#171717] dark:text-[#F5D900]'
                      : 'bg-black/[0.04] dark:bg-white/[0.04] border-black/[0.08] dark:border-white/[0.1] text-[#5C5C66] dark:text-[#D4D4D8] hover:border-[#F5D900]/45 hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active 5-Question Quiz Workspace */}
      <AnimatePresence mode="wait">
        {questions.length > 0 && (
          <motion.div
            key={`quiz-batch-${batchCount}-${activeLessonTitle}`}
            initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: 10}}
            animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, y: 0}}
            exit={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: -8}}
            transition={IOS_SPRING}
            className="space-y-4"
          >
            {/* Progress / Result Summary Banner */}
            {!revealed ? (
              <div className="glass-card rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 text-xs font-bold text-[#171717] dark:text-white">
                  <span className="truncate">{activeLessonTitle}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-28 sm:w-40 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#E6C200] dark:bg-[#F5D900] transition-all duration-200"
                      style={{width: `${(answeredCount / questions.length) * 100}%`}}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <motion.div
                initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, scale: 0.98, y: 6}}
                animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, scale: 1, y: 0}}
                transition={IOS_SPRING}
                className="glass-toolbar rounded-3xl p-5 sm:p-6 border border-[#F59E0B]/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 border ${
                      scoreCount >= 3
                        ? 'bg-[#10B981]/16 border-[#10B981]/45 text-[#10B981]'
                        : 'bg-[#F59E0B]/16 border-[#F59E0B]/45 text-[#F59E0B]'
                    }`}
                  >
                    <Award className="h-7 w-7" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#5C5C66] dark:text-[#A4A4B0]">
                        {c.scoreLabel}
                      </span>
                      <span aria-hidden="true" className="text-black/30 dark:text-white/25">
                        ·
                      </span>
                      <span className="text-xs font-bold text-[#171717] dark:text-white truncate">
                        {activeLessonTitle}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#171717] dark:text-white">
                        {scoreCount} / {questions.length}
                      </span>
                      <span
                        className={`text-sm font-extrabold font-mono tabular-nums ${
                          scoreCount >= 3 ? 'text-[#10B981]' : 'text-[#F59E0B]'
                        }`}
                      >
                        ({scorePercent}%)
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-[#5C5C66] dark:text-[#D4D4D8]">
                      {resultMessage}
                    </p>
                  </div>
                </div>

                <motion.button
                  type="button"
                  disabled={generating}
                  whileTap={prefersReducedMotion ? undefined : {scale: 0.97}}
                  onClick={() => void handleGenerateQuiz(activeLessonTitle)}
                  className="liquid-btn liquid-btn-primary min-h-[46px] px-5 py-2.5 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {generating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  <span>{c.regenerateBtn}</span>
                </motion.button>
              </motion.div>
            )}

            {/* 5 Questions List */}
            <div className="space-y-4">
              {questions.map((q, qIdx) => {
                const picked = answers[q.id];
                const isCorrectPick = picked === q.correctOption;

                return (
                  <motion.article
                    key={q.id}
                    initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, y: 8}}
                    animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, y: 0}}
                    transition={{...IOS_SPRING, delay: prefersReducedMotion ? 0 : qIdx * 0.035}}
                    className={`glass-card rounded-3xl p-4 sm:p-5 space-y-3.5 ${
                      revealed
                        ? isCorrectPick
                          ? 'border-[#10B981]/45'
                          : 'border-[#EF4444]/45'
                        : ''
                    }`}
                  >
                    {/* Question Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#5C5C66] dark:text-[#A4A4B0]">
                        <span className="font-mono font-extrabold text-[#B89B00] dark:text-[#F5D900] tabular-nums">
                          {c.questionPrefix} {qIdx + 1}
                        </span>
                        {q.focusTag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{q.focusTag}</span>
                          </>
                        )}
                      </div>

                      {revealed && (
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                            isCorrectPick ? 'text-[#10B981]' : 'text-[#EF4444]'
                          }`}
                        >
                          {isCorrectPick ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 shrink-0" />
                              <span>{c.correctBadge}</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 shrink-0" />
                              <span>{picked ? c.wrongBadge : c.unansweredNote}</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <h3
                      dir="auto"
                      className="text-sm sm:text-base font-extrabold text-[#171717] dark:text-white leading-relaxed"
                    >
                      {q.question}
                    </h3>

                    {/* Options A / B / C */}
                    <div className="grid grid-cols-1 gap-2.5">
                      {OPTION_KEYS.map((optKey) => {
                        const isSelected = picked === optKey;
                        const isCorrectOption = q.correctOption === optKey;
                        const isWrongSelection = revealed && isSelected && !isCorrectOption;
                        const isRevealedCorrect = revealed && isCorrectOption;

                        let cardClasses =
                          'border-black/[0.09] dark:border-white/[0.1] bg-black/[0.025] dark:bg-white/[0.03] text-[#171717] dark:text-[#E4E4E7] hover:border-[#F5D900]/50 hover:bg-black/[0.045] dark:hover:bg-white/[0.06]';
                        let badgeClasses =
                          'bg-black/[0.07] dark:bg-white/[0.08] text-[#171717] dark:text-white border-black/10 dark:border-white/15';

                        if (!revealed && isSelected) {
                          cardClasses =
                            'border-[#E6C200] dark:border-[#F5D900] bg-[#E6C200]/14 dark:bg-[#F5D900]/14 text-[#171717] dark:text-white shadow-[0_0_20px_-8px_rgba(245,217,0,0.45)]';
                          badgeClasses =
                            'bg-[#E6C200] dark:bg-[#F5D900] text-[#090909] border-transparent';
                        } else if (isRevealedCorrect) {
                          cardClasses =
                            'border-[#10B981]/75 bg-[#10B981]/16 text-[#065F46] dark:text-[#ECFDF5] shadow-[0_0_22px_-8px_rgba(16,185,129,0.5)]';
                          badgeClasses = 'bg-[#10B981] text-[#052E16] border-transparent';
                        } else if (isWrongSelection) {
                          cardClasses =
                            'border-[#EF4444]/75 bg-[#EF4444]/16 text-[#991B1B] dark:text-[#FEE2E2] shadow-[0_0_22px_-8px_rgba(239,68,68,0.45)]';
                          badgeClasses = 'bg-[#EF4444] text-white border-transparent';
                        } else if (revealed) {
                          cardClasses =
                            'border-black/[0.06] dark:border-white/[0.07] bg-transparent text-[#5C5C66] dark:text-[#8E8E9B] opacity-70';
                        }

                        return (
                          <button
                            key={optKey}
                            type="button"
                            disabled={revealed}
                            onClick={() =>
                              setAnswers((prev) => ({
                                ...prev,
                                [q.id]: optKey,
                              }))
                            }
                            className={`w-full min-h-[48px] rounded-2xl border px-3.5 py-2.5 flex items-center gap-3 text-start transition-all duration-150 ${
                              !revealed ? 'active:scale-[0.985] cursor-pointer' : 'cursor-default'
                            } ${cardClasses}`}
                          >
                            <span
                              className={`h-7 w-7 rounded-xl border font-mono text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors ${badgeClasses}`}
                            >
                              {isRevealedCorrect ? (
                                <Check className="h-4 w-4 stroke-[2.75]" />
                              ) : isWrongSelection ? (
                                <X className="h-4 w-4 stroke-[2.75]" />
                              ) : (
                                optKey
                              )}
                            </span>

                            <span dir="auto" className="flex-1 text-xs sm:text-sm font-semibold leading-snug">
                              {q.options[optKey]}
                            </span>

                            <span className="font-mono text-[11px] font-bold opacity-65 shrink-0">
                              {optKey}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Revealed Explanation */}
                    {revealed && q.explanation && (
                      <div
                        className={`rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                          isCorrectPick
                            ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#065F46] dark:text-[#D1FAE5]'
                            : 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#78350F] dark:text-[#FEF3C7]'
                        }`}
                      >
                        <strong className="me-1.5 font-extrabold">{c.explanationLabel}:</strong>
                        <span dir="auto">{q.explanation}</span>
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </div>

            {/* Bottom Action Bar ("استظهار النتيجة" or Generate 5 Fresh Questions) */}
            <div className="glass-toolbar rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              {!revealed ? (
                <>
                  <p className="text-xs font-medium text-[#5C5C66] dark:text-[#A4A4B0]">
                    {allAnswered
                      ? `${answeredCount} / ${questions.length} — ${c.revealBtn}`
                      : c.answerAllHint}
                  </p>
                  <motion.button
                    type="button"
                    disabled={!allAnswered}
                    whileTap={allAnswered && !prefersReducedMotion ? {scale: 0.97} : undefined}
                    onClick={() => setRevealed(true)}
                    className="liquid-btn liquid-btn-primary w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{c.revealBtn}</span>
                  </motion.button>
                </>
              ) : (
                <>
                  <div className="text-xs sm:text-sm font-bold text-[#171717] dark:text-white flex items-center gap-2">
                    <span>{c.scoreLabel}:</span>
                    <span className="font-mono text-[#10B981] font-extrabold tabular-nums">
                      {scoreCount} / {questions.length} ({scorePercent}%)
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    disabled={generating}
                    whileTap={prefersReducedMotion ? undefined : {scale: 0.97}}
                    onClick={() => void handleGenerateQuiz(activeLessonTitle)}
                    className="liquid-btn liquid-btn-primary w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-2xl inline-flex items-center justify-center gap-2 text-sm font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    {generating ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : (
                      <RefreshCw className="h-4 w-4 shrink-0" />
                    )}
                    <span>{c.regenerateBtn}</span>
                  </motion.button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
