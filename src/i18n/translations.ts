import type {Language} from '../types';

export interface TranslationDict {
  brandName: string;
  brandSubtitle: string;
  loginTitle: string;
  loginSubtitle: string;
  username: string;
  usernamePlaceholder: string;
  password: string;
  passwordPlaceholder: string;
  signIn: string;
  signingIn: string;
  showPassword: string;
  hidePassword: string;
  invalidCredentials: string;
  accountDisabled: string;
  supabaseMissingBanner: string;
  openSetupGuide: string;
  setupGuideTitle: string;
  copySql: string;
  copiedSql: string;
  close: string;
  // Navigation
  tabLessons: string;
  tabGrades: string;
  tabAnnouncements: string;
  tabPractice: string;
  tabChat: string;
  tabExtensions: string;
  tabSettings: string;
  tabLessonsManager: string;
  tabGradesManager: string;
  tabAnnouncementsManager: string;
  tabAccounts: string;
  roleTeacher: string;
  roleAdmin: string;
  roleStudent: string;
  // Topbar / Extras & Notifications
  searchPlaceholder: string;
  searchShortcutHint: string;
  notifications: string;
  noNotifications: string;
  markAllRead: string;
  markRead: string;
  deleteNotif: string;
  filterUnread: string;
  newLessonNotif: string;
  newAnnouncementNotif: string;
  newGradeNotif: string;
  justNow: string;
  minutesAgo: string;
  hoursAgo: string;
  daysAgo: string;
  eventMessage: string;
  eventLesson: string;
  eventAnnouncement: string;
  eventGrade: string;
  eventRegistration: string;
  eventComment: string;
  eventContact: string;
  eventSupport: string;
  eventSystem: string;
  notifSettingsTitle: string;
  notifSettingsSubtitle: string;
  masterNotifLabel: string;
  soundAlertsLabel: string;
  soundVolumeLabel: string;
  soundPresetLabel: string;
  testSound: string;
  presetPulse: string;
  presetChime: string;
  presetChord: string;
  presetAlert: string;
  browserPushTitle: string;
  pushStatusGranted: string;
  pushStatusDenied: string;
  pushStatusDefault: string;
  pushStatusUnsupported: string;
  pushServerReady: string;
  pushServerNotConfigured: string;
  pushServerMissingHint: string;
  enablePushBtn: string;
  disablePushBtn: string;
  testPushBtn: string;
  testPushSentServer: string;
  testPushSentLocal: string;
  supportCardTitle: string;
  supportCardSubtitle: string;
  supportCategoryLabel: string;
  supportSubjectPlaceholder: string;
  supportMessagePlaceholder: string;
  sendSupportBtn: string;
  supportSentSuccess: string;
  quickSettingsTitle: string;
  muteSoundsQuick: string;
  unmuteSoundsQuick: string;
  openNotifSettings: string;
  openAccountSettings: string;
  offlineBanner: string;
  installApp: string;
  installIOS: string;
  // Lessons
  continueWhereLeftOff: string;
  continueReading: string;
  foldersTitle: string;
  foldersSubtitle: string;
  lessonsCount: string;
  viewsCount: string;
  backToFolders: string;
  downloadPdf: string;
  openInNewTab: string;
  googleViewerMode: string;
  directPdfMode: string;
  loadingPdf: string;
  pdfFallbackHint: string;
  googleViewerHint: string;
  selectLessonPrompt: string;
  noFoldersTitle: string;
  noFoldersDesc: string;
  noLessonsTitle: string;
  noLessonsDesc: string;
  pagesCountLabel: string;
  pageSingularLabel: string;
  pageOfLabel: string;
  readBookLabel: string;
  downloadShortLabel: string;
  moreActions: string;
  moveUpLabel: string;
  moveDownLabel: string;
  pageReadingMode: string;
  scrollReadingMode: string;
  zoomInLabel: string;
  zoomOutLabel: string;
  thumbnailsToggle: string;
  prevPageLabel: string;
  nextPageLabel: string;
  ebookModeLabel: string;
  // Announcements
  announcementsTitle: string;
  announcementsSubtitle: string;
  downloadNow: string;
  noAnnouncementsTitle: string;
  noAnnouncementsDesc: string;
  // Practice Playground
  playgroundTitle: string;
  playgroundSubtitle: string;
  runCode: string;
  resetCode: string;
  fullscreen: string;
  exitFullscreen: string;
  downloadHtml: string;
  snippets: string;
  saveSnippet: string;
  snippetNamePlaceholder: string;
  loadSnippet: string;
  deleteSnippet: string;
  noSnippets: string;
  codeView: string;
  splitView: string;
  previewView: string;
  autoRunLabel: string;
  formatCode: string;
  consoleTitle: string;
  clearConsole: string;
  noConsoleLogs: string;
  starterTemplates: string;
  templateGlassCard: string;
  templateCounter: string;
  templateTodo: string;
  updateSnippet: string;
  viewportFull: string;
  viewportMobile: string;
  noSearchResults: string;
  shortcutsHint: string;
  pasteAndRun: string;
  desktopPasteCode: string;
  pastePermissionHint: string;
  pastedAndUpdated: string;
  devicePhone: string;
  deviceTablet: string;
  deviceDesktop: string;
  orientationPortrait: string;
  orientationLandscape: string;
  zoomFit: string;
  reloadPreview: string;
  layoutStacked: string;
  smartPasteLabel: string;
  smartPastedSplit: string;
  livePreviewStage: string;
  saveProjectBtn: string;
  // Extensions (Smart Lesson Scanner)
  extTitle: string;
  extSubtitle: string;
  extOpenCamera: string;
  extUploadImage: string;
  extCaptureFrame: string;
  extRetakeOrClear: string;
  extOutputLangLabel: string;
  extSwitchLangHint: string;
  extGenerateBtn: string;
  extGeneratingBtn: string;
  extGeneratingHint: string;
  extDropHint: string;
  extEmptyTitle: string;
  extEmptyDesc: string;
  extCopyNote: string;
  extCopiedNote: string;
  extDownloadHtml: string;
  extPrintPdf: string;
  extSaveNote: string;
  extSavedNote: string;
  extSavedNotesTitle: string;
  extNoSavedNotes: string;
  extDeleteSavedNote: string;
  extKeyTakeaways: string;
  extScanSuccess: string;
  extScanErrorFallback: string;
  extErrMissingKey: string;
  extErrInvalidKey: string;
  extErrModel: string;
  extErrAuth: string;
  extErrImage: string;
  extErrQuota: string;
  extErrNetwork: string;
  extErrUnreadable: string;
  extErrServerPrefix: string;
  extCameraError: string;
  extAiPoweredBadge: string;
  extUploadReadyLabel: string;
  extStepReading: string;
  extStepHandwriting: string;
  extStepFixing: string;
  extStepFormatting: string;
  // Chat
  chatTitle: string;
  chatSubtitle: string;
  onlineNow: string;
  offlineStatus: string;
  lastSeen: string;
  messagePlaceholder: string;
  send: string;
  replyTo: string;
  cancelReply: string;
  uploadImage: string;
  deleteMessage: string;
  noMessagesTitle: string;
  noMessagesDesc: string;
  editMessage: string;
  editedTag: string;
  pinMessage: string;
  unpinMessage: string;
  pinnedMessagesLabel: string;
  shareCodeSnippet: string;
  codeLanguageLabel: string;
  codeCaptionPlaceholder: string;
  codeContentPlaceholder: string;
  sendCodeSnippet: string;
  copyCode: string;
  copiedCode: string;
  onlineUsersTitle: string;
  typingSingle: string;
  typingMultiple: string;
  scrollToBottom: string;
  dropImageHint: string;
  reactWithEmoji: string;
  quotedMessageMissing: string;
  recordVoice: string;
  cancelRecording: string;
  sendVoice: string;
  recordingLabel: string;
  uploadingVoice: string;
  micPermissionDenied: string;
  micInsecureContext: string;
  micIframeBlockedHint: string;
  micNotFound: string;
  micUnsupported: string;
  voiceMessageLabel: string;
  loadOlderMessages: string;
  loadingOlderMessages: string;
  tabShortLessons: string;
  tabShortGrades: string;
  tabShortTools: string;
  tabShortPractice: string;
  tabShortChat: string;
  tabShortExtensions: string;
  tabShortAccounts: string;
  tabShortAnnouncements: string;
  tabShortSettings: string;
  teacherQuickTools: string;
  // Settings
  settingsTitle: string;
  settingsSubtitle: string;
  profileSection: string;
  displayName: string;
  uploadPhoto: string;
  takePhoto: string;
  capturePhoto: string;
  cancel: string;
  saveChanges: string;
  saving: string;
  preferencesSection: string;
  languageLabel: string;
  themeLabel: string;
  darkMode: string;
  lightMode: string;
  securitySection: string;
  securitySessionTitle: string;
  securitySessionSubtitle: string;
  newPassword: string;
  confirmPassword: string;
  updatePassword: string;
  passwordMismatch: string;
  passwordTooShort: string;
  logout: string;
  signOutSubtitle: string;
  changeCover: string;
  uploadingCover: string;
  changeAvatar: string;
  coverUpdated: string;
  avatarUpdated: string;
  coverColumnMissingHint: string;
  readonlyAccountHint: string;
  languageCycleHint: string;
  editProfileAndAvatar: string;
  backLabel: string;
  siteSettingsSection: string;
  platformNameLabel: string;
  welcomeMessageLabel: string;
  allowChatImagesLabel: string;
  // Teacher Lessons Manager
  createFolder: string;
  editFolder: string;
  deleteFolder: string;
  deleteLesson: string;
  deleteFolderWarning: string;
  folderTitleLabel: string;
  folderDescLabel: string;
  coverImageLabel: string;
  uploadLessonPdf: string;
  lessonTitleLabel: string;
  lessonDescLabel: string;
  selectPdfFile: string;
  uploading: string;
  deleting: string;
  reorderHint: string;
  rename: string;
  delete: string;
  confirmDelete: string;
  onlyCreatorCanDelete: string;
  deleteBlockedPermission: string;
  editBlockedPermission: string;
  save: string;
  // Teacher Announcements Manager
  addSoftware: string;
  editSoftware: string;
  softwareName: string;
  softwareVersion: string;
  softwareCategory: string;
  softwareDesc: string;
  softwareDownloadUrl: string;
  softwareImage: string;
  // Teacher Accounts Manager
  accountsTitle: string;
  accountsSubtitle: string;
  totalStudents: string;
  activeToday: string;
  totalLessonsStat: string;
  addAccount: string;
  searchUsersPlaceholder: string;
  filterAll: string;
  filterActive: string;
  filterInactive: string;
  statusActive: string;
  statusDisabled: string;
  resetPassword: string;
  disableAccount: string;
  enableAccount: string;
  deleteAccount: string;
  accountRole: string;
  classSection: string;
  selectSectionPlaceholder: string;
  customSectionLabel: string;
  customSectionPlaceholder: string;
  sectionRequiredError: string;
  fullNamePlaceholder: string;
  allSectionsFilter: string;
  accountCreatedSuccess: string;
  actions: string;
  noAccountsFound: string;
  refreshList: string;
  // Grades / Scores PDFs
  gradesTitle: string;
  gradesSubtitle: string;
  gradesManagerSubtitle: string;
  uploadGradePdf: string;
  editGradePdf: string;
  gradeTitleLabel: string;
  gradeCategoryLabel: string;
  gradeCategoryExam: string;
  gradeCategoryQuiz: string;
  gradeCategoryHomework: string;
  gradeCategoryProject: string;
  gradeTargetLabel: string;
  gradeTargetAll: string;
  gradeScoreLabel: string;
  gradeNotesLabel: string;
  noGradesTitle: string;
  noGradesDesc: string;
  gradeAllFilter: string;
  gradeSharedLabel: string;
  gradePersonalLabel: string;
}

export const translations: Record<Language, TranslationDict> = {
  ar: {
    brandName: 'TS Webo',
    brandSubtitle: 'أكاديمية تطوير الويب',
    loginTitle: 'تسجيل الدخول إلى TS Webo',
    loginSubtitle: 'أدخل اسم المستخدم وكلمة المرور للوصول إلى الدروس وبيئة التطبيق العملي',
    username: 'اسم المستخدم',
    usernamePlaceholder: 'أدخل اسم المستخدم',
    password: 'كلمة المرور',
    passwordPlaceholder: 'أدخل كلمة المرور',
    signIn: 'دخول إلى المنصة',
    signingIn: 'جاري التحقق...',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
    invalidCredentials: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
    accountDisabled: 'تم تعطيل هذا الحساب من قِبل الأستاذ.',
    supabaseMissingBanner: 'بيئة Supabase غير مضبوطة بعد. أضف مفاتيح المشروع في المتغيرات البيئية.',
    openSetupGuide: 'دليل الإعداد و SQL',
    setupGuideTitle: 'إعداد قاعدة بيانات Supabase',
    copySql: 'نسخ كود SQL',
    copiedSql: 'تم النسخ',
    close: 'إغلاق',
    tabLessons: 'الدروس',
    tabGrades: 'النقاط',
    tabAnnouncements: 'البرامج والأدوات',
    tabPractice: 'التطبيق العملي',
    tabChat: 'الدردشة',
    tabExtensions: 'الإضافات',
    tabSettings: 'الإعدادات',
    tabLessonsManager: 'إدارة الدروس',
    tabGradesManager: 'إدارة النقاط',
    tabAnnouncementsManager: 'إدارة الإعلانات',
    tabAccounts: 'الحسابات',
    roleTeacher: 'أستاذ',
    roleAdmin: 'مدير',
    roleStudent: 'طالب',
    searchPlaceholder: 'ابحث في الدروس، المجلدات، البرامج...',
    searchShortcutHint: 'Ctrl+K',
    notifications: 'الإشعارات',
    noNotifications: 'لا توجد إشعارات جديدة حالياً',
    markAllRead: 'تعيين الكل كمقروء',
    markRead: 'تحديد كمقروء',
    deleteNotif: 'حذف الإشعار',
    filterUnread: 'غير المقروءة',
    newLessonNotif: 'درس جديد',
    newAnnouncementNotif: 'برنامج جديد',
    newGradeNotif: 'نقاط جديدة',
    justNow: 'الآن',
    minutesAgo: 'منذ {n} د',
    hoursAgo: 'منذ {n} س',
    daysAgo: 'منذ {n} ي',
    eventMessage: 'رسالة جديدة',
    eventLesson: 'درس / منشور',
    eventAnnouncement: 'إعلان / أداة',
    eventGrade: 'كشف نقاط',
    eventRegistration: 'تسجيل عضو جديد',
    eventComment: 'تعليق / رد',
    eventContact: 'رسالة تواصل',
    eventSupport: 'طلب دعم',
    eventSystem: 'نشاط النظام',
    notifSettingsTitle: 'مركز الإشعارات والتنبيهات الصوتية',
    notifSettingsSubtitle: 'التحكم الكامل في إشعارات المتصفح الفورية، الأصوات لكل حدث، وإشعارات الخلفية',
    masterNotifLabel: 'تفعيل الإشعارات الفورية',
    soundAlertsLabel: 'تشغيل التنبيهات الصوتية',
    soundVolumeLabel: 'مستوى الصوت',
    soundPresetLabel: 'نغمة التنبيه',
    testSound: 'تجربة الصوت',
    presetPulse: 'نبضة رسائل (Pulse)',
    presetChime: 'رنين دروس (Chime)',
    presetChord: 'وتر كهربائي (Chord)',
    presetAlert: 'تنبيه إداري (Alert)',
    browserPushTitle: 'حالة إشعارات الدفع للمتصفح (Web Push)',
    pushStatusGranted: 'مفعّل في المتصفح',
    pushStatusDenied: 'محظور في إعدادات المتصفح',
    pushStatusDefault: 'بانتظار الإذن',
    pushStatusUnsupported: 'غير مدعوم في هذا المتصفح',
    pushServerReady: 'خادم VAPID جاهز لإرسال الإشعارات في الخلفية',
    pushServerNotConfigured: 'مفاتيح VAPID غير مضافة على الخادم بعد (الإشعارات الفورية داخل التطبيق تعمل بشكل كامل)',
    pushServerMissingHint: 'لإرسال الإشعارات عند إغلاق التبويب، أضف VAPID_PUBLIC_KEY و VAPID_PRIVATE_KEY و SUPABASE_SERVICE_ROLE_KEY في ملف البيئة وشغّل schema.sql.',
    enablePushBtn: 'تفعيل الإشعارات',
    disablePushBtn: 'إلغاء الاشتراك',
    testPushBtn: 'إرسال إشعار تجريبي',
    testPushSentServer: 'تم إرسال إشعار Push عبر الخادم بنجاح!',
    testPushSentLocal: 'تم عرض إشعار المتصفح التجريبي بنجاح.',
    supportCardTitle: 'التواصل وطلب الدعم من الأستاذ',
    supportCardSubtitle: 'أرسل استفساراً أو بلاغاً تقنياً ليصل فوراً كإشعار مباشر للأستاذ',
    supportCategoryLabel: 'نوع الطلب',
    supportSubjectPlaceholder: 'عنوان الرسالة (مثال: استفسار حول الدرس الثالث)',
    supportMessagePlaceholder: 'اكتب تفاصيل سؤالك أو طلب الدعم هنا...',
    sendSupportBtn: 'إرسال للأستاذ',
    supportSentSuccess: 'تم إرسال رسالتك وإشعار الأستاذ بنجاح!',
    quickSettingsTitle: 'إعدادات سريعة',
    muteSoundsQuick: 'كتم أصوات الإشعارات',
    unmuteSoundsQuick: 'تفعيل أصوات الإشعارات',
    openNotifSettings: 'إعدادات الإشعارات والأصوات',
    openAccountSettings: 'إعدادات الحساب والملف الشخصي',
    offlineBanner: 'وضع عدم الاتصال — يتم استخدام النسخة المحفوظة محلياً',
    installApp: 'تثبيت التطبيق',
    installIOS: 'تثبيت على iOS',
    continueWhereLeftOff: 'تابع من حيث توقفت',
    continueReading: 'متابعة القراءة',
    foldersTitle: 'مكتبة الدروس',
    foldersSubtitle: 'اختر مجلداً لتصفح الدروس المرتبة ومطالعتها مباشرة بصيغة PDF',
    lessonsCount: 'درس',
    viewsCount: 'مشاهدة',
    backToFolders: 'العودة إلى المجلدات',
    downloadPdf: 'تحميل PDF',
    openInNewTab: 'فتح الملف في تبويب جديد',
    googleViewerMode: 'عارض Google',
    directPdfMode: 'العارض المباشر',
    loadingPdf: 'جاري تحميل ملف PDF...',
    pdfFallbackHint: 'إذا لم يظهر الملف على هاتفك، افتحه في تبويب جديد أو قم بتحميله',
    googleViewerHint: 'يتم العرض عبر Google Docs Viewer لفتح آمن ومتوافق مع كل المتصفحات',
    selectLessonPrompt: 'اختر درساً من القائمة لعرضه هنا',
    noFoldersTitle: 'لا توجد مجلدات دروس بعد',
    noFoldersDesc: 'سيظهر هنا محتوى الدورات بمجرد إضافتها من قِبل الأستاذ.',
    noLessonsTitle: 'هذا المجلد فارغ حالياً',
    noLessonsDesc: 'لم تتم إضافة ملفات PDF داخل هذا المجلد بعد.',
    pagesCountLabel: 'صفحات',
    pageSingularLabel: 'صفحة',
    pageOfLabel: 'صفحة {current} من {total}',
    readBookLabel: 'قراءة الدرس',
    downloadShortLabel: 'تحميل',
    moreActions: 'المزيد من الخيارات',
    moveUpLabel: 'تحريك للأعلى',
    moveDownLabel: 'تحريك للأسفل',
    pageReadingMode: 'صفحة بصفحة',
    scrollReadingMode: 'تمرير عمودي',
    zoomInLabel: 'تكبير',
    zoomOutLabel: 'تصغير',
    thumbnailsToggle: 'صفحات الكتاب',
    prevPageLabel: 'الصفحة السابقة',
    nextPageLabel: 'الصفحة التالية',
    ebookModeLabel: 'قارئ الكتاب الرقمي',
    announcementsTitle: 'البرامج والأدوات الموصى بها',
    announcementsSubtitle: 'مجموعة البرامج والتطبيقات التي يعتمدها الأستاذ خلال الدورة مع روابط التحميل المباشرة',
    downloadNow: 'تحميل البرنامج',
    noAnnouncementsTitle: 'لا توجد برامج منشورة حالياً',
    noAnnouncementsDesc: 'ستظهر هنا روابط البرامج والأدوات فور إضافتها من الأستاذ.',
    playgroundTitle: 'بيئة التطبيق العملي',
    playgroundSubtitle: 'اكتب HTML و CSS و JavaScript وشاهد النتيجة الحية فوراً — محلياً بالكامل وبدون قيود',
    runCode: 'تشغيل',
    resetCode: 'إعادة ضبط',
    fullscreen: 'ملء الشاشة',
    exitFullscreen: 'تصغير',
    downloadHtml: 'تصدير HTML',
    snippets: 'مشاريعي المحفوظة',
    saveSnippet: 'حفظ النسخة',
    snippetNamePlaceholder: 'اسم المشروع (مثال: بطاقة شخصية)',
    loadSnippet: 'فتح',
    deleteSnippet: 'حذف',
    noSnippets: 'لا توجد أكواد محفوظة بعد',
    codeView: 'المحرر',
    splitView: 'منقسم',
    previewView: 'المعاينة',
    autoRunLabel: 'تشغيل تلقائي',
    formatCode: 'تنسيق',
    consoleTitle: 'وحدة التحكم (Console)',
    clearConsole: 'مسح',
    noConsoleLogs: 'لا توجد رسائل أو أخطاء في وحدة التحكم بعد.',
    starterTemplates: 'قوالب جاهزة',
    templateGlassCard: 'بطاقة زجاجية',
    templateCounter: 'عدّاد تفاعلي',
    templateTodo: 'قائمة مهام DOM',
    updateSnippet: 'تحديث المشروع',
    viewportFull: 'كامل',
    viewportMobile: 'هاتف',
    noSearchResults: 'لم يتم العثور على نتائج مطابقة',
    shortcutsHint: 'Ctrl+Enter للتشغيل · Ctrl+S للحفظ',
    pasteAndRun: 'لصق وتجربة',
    desktopPasteCode: 'لصق كود',
    pastePermissionHint: 'استخدم Ctrl+V (أو Cmd+V) للصق الكود مباشرة داخل المحرر',
    pastedAndUpdated: 'تم لصق الكود وتحديث المعاينة',
    devicePhone: 'هاتف',
    deviceTablet: 'تابلت',
    deviceDesktop: 'سطح المكتب',
    orientationPortrait: 'عمودي',
    orientationLandscape: 'أفقي',
    zoomFit: 'ملاءمة',
    reloadPreview: 'إعادة تشغيل',
    layoutStacked: 'مكدس',
    smartPasteLabel: 'لصق كود',
    smartPastedSplit: 'تم تفكيك الكود تلقائياً إلى HTML و CSS و JS وتشغيله',
    livePreviewStage: 'المعاينة الحية',
    saveProjectBtn: 'حفظ المشروع',
    extTitle: 'الإضافات · ماسح الدروس الذكي',
    extSubtitle: 'صوّر السبورة أو الدفتر أو ارفع صورة الدرس لتحويلها فوراً إلى ورقة مراجعة منظمة بأكواد واضحة',
    extOpenCamera: 'تصوير الدرس بالكاميرا',
    extUploadImage: 'رفع صورة الدرس',
    extCaptureFrame: 'التقاط الصورة',
    extRetakeOrClear: 'تغيير الصورة',
    extOutputLangLabel: 'لغة الشرح والملاحظات',
    extSwitchLangHint: 'إعادة التوليد باللغة:',
    extGenerateBtn: 'تحليل وإنشاء ورقة الدرس',
    extGeneratingBtn: 'جاري قراءة وتنسيق الدرس...',
    extGeneratingHint: 'يتم استخراج النصوص والأكواد والمخططات وتصحيح الصياغة بدقة...',
    extDropHint: 'اسحب صورة الدرس هنا أو اختر من الكاميرا / الملفات',
    extEmptyTitle: 'ورقة الدرس التفاعلية ستظهر هنا',
    extEmptyDesc: 'التقط صورة واضحة لدرس أو مخطط، وسيتم تنظيمها في أقسام مرقمة وأكواد وملاحظات جاهزة للحفظ والطباعة.',
    extCopyNote: 'نسخ الملخص',
    extCopiedNote: 'تم النسخ',
    extDownloadHtml: 'تحميل الورقة',
    extPrintPdf: 'طباعة / PDF',
    extSaveNote: 'حفظ في ملاحظاتي',
    extSavedNote: 'تم الحفظ',
    extSavedNotesTitle: 'الأوراق المحفوظة',
    extNoSavedNotes: 'لا توجد أوراق دروس محفوظة بعد.',
    extDeleteSavedNote: 'حذف الورقة',
    extKeyTakeaways: 'أهم نقاط المراجعة',
    extScanSuccess: 'تم تحويل الدرس إلى ورقة مراجعة منظمة بنجاح!',
    extScanErrorFallback: 'تعذر تحليل الصورة حالياً. يرجى التحقق من التفاصيل وإعادة المحاولة.',
    extErrMissingKey: 'مفتاح Gemini API غير مضاف على الخادم بعد. أضف GEMINI_API_KEY في متغيرات البيئة لتفعيل الماسح الذكي.',
    extErrInvalidKey: 'مفتاح Gemini API غير صالح أو لا يملك صلاحية الوصول. يرجى التحقق من المفتاح في إعدادات البيئة.',
    extErrModel: 'نموذج Gemini المستخدم غير متاح أو غير مدعوم حالياً على الخادم.',
    extErrAuth: 'انتهت جلسة تسجيل الدخول أو غير مصرح بها. يرجى إعادة تسجيل الدخول والمحاولة مجدداً.',
    extErrImage: 'صيغة أو حجم الصورة المرفوعة غير صالح. استخدم صورة JPEG أو PNG أو WebP صالحة.',
    extErrQuota: 'تم بلوغ الحد الأقصى لطلبات Gemini API مؤقتاً. انتظر قليلاً ثم أعد المحاولة.',
    extErrNetwork: 'تعذر الاتصال بخدمة Gemini بسبب ضعف الشبكة أو انقطاعها. تحقق من الإنترنت وأعد المحاولة.',
    extErrUnreadable: 'لم يتمكن الماسح من قراءة محتوى واضح من هذه الصورة أو تعذر استخراج المخرجات.',
    extErrServerPrefix: 'حدث خطأ أثناء تحليل الدرس عبر الخادم',
    extCameraError: 'تعذر فتح الكاميرا المباشرة. يمكنك استخدام زر رفع الصورة أو كاميرا الهاتف.',
    extAiPoweredBadge: 'AI Powered',
    extUploadReadyLabel: 'تم تجهيز الصورة بنجاح',
    extStepReading: 'جاري قراءة الصورة...',
    extStepHandwriting: 'جاري تحليل خط اليد...',
    extStepFixing: 'جاري تصحيح الأخطاء...',
    extStepFormatting: 'جاري تنسيق الورقة...',
    chatTitle: 'غرفة النقاش المباشر',
    chatSubtitle: 'تواصل فوري مع الأستاذ وزملائك الطلاب، مع مشاركة الصور والرد على الرسائل',
    onlineNow: 'متصل الآن',
    offlineStatus: 'غير متصل',
    lastSeen: 'آخر ظهور',
    messagePlaceholder: 'اكتب رسالتك هنا...',
    send: 'إرسال',
    replyTo: 'رد على',
    cancelReply: 'إلغاء الرد',
    uploadImage: 'إرفاق صورة',
    deleteMessage: 'حذف الرسالة',
    noMessagesTitle: 'ابدأ المحادثة الأولى',
    noMessagesDesc: 'اطرح سؤالك أو شارك كوداً مع الأستاذ والطلاب في الوقت الحقيقي.',
    editMessage: 'تعديل',
    editedTag: 'معدّلة',
    pinMessage: 'تثبيت الرسالة',
    unpinMessage: 'إلغاء التثبيت',
    pinnedMessagesLabel: 'رسالة مثبتة',
    shareCodeSnippet: 'مشاركة كود برمجي',
    codeLanguageLabel: 'لغة الكود',
    codeCaptionPlaceholder: 'وصف مختصر للكود (اختياري)',
    codeContentPlaceholder: 'الصق أو اكتب الكود هنا...',
    sendCodeSnippet: 'إرسال الكود',
    copyCode: 'نسخ الكود',
    copiedCode: 'تم النسخ',
    onlineUsersTitle: 'المتصلون الآن',
    typingSingle: 'يكتب الآن...',
    typingMultiple: 'يكتبون الآن...',
    scrollToBottom: 'الانتقال إلى الأسفل',
    dropImageHint: 'أفلت الصورة هنا لإرفاقها في الدردشة',
    reactWithEmoji: 'تفاعل',
    quotedMessageMissing: 'رسالة محذوفة',
    recordVoice: 'تسجيل رسالة صوتية',
    cancelRecording: 'إلغاء التسجيل',
    sendVoice: 'إرسال الصوت',
    recordingLabel: 'جاري التسجيل...',
    uploadingVoice: 'جاري رفع الصوت...',
    micPermissionDenied: 'تم رفض إذن الميكروفون. فعّل إذن الميكروفون من إعدادات الموقع في المتصفح (أو افتح المنصة في تبويب مستقل خارج إطار المعاينة).',
    micInsecureContext: 'تسجيل الصوت يتطلب اتصالاً آمناً (HTTPS). افتح المنصة عبر رابط HTTPS لتفعيل الميكروفون.',
    micIframeBlockedHint: 'إذا كان المتصفح أو إطار المعاينة يحجب الميكروفون، فعّل الإذن من أيقونة القفل في شريط العنوان أو افتح المنصة في تبويب جديد.',
    micNotFound: 'لم يتم العثور على ميكروفون متاح أو أنه قيد الاستخدام حالياً من تطبيق آخر.',
    micUnsupported: 'المتصفح الحالي لا يدعم تسجيل الصوت.',
    voiceMessageLabel: 'رسالة صوتية',
    loadOlderMessages: 'تحميل رسائل أقدم',
    loadingOlderMessages: 'جاري التحميل...',
    tabShortLessons: 'الدروس',
    tabShortGrades: 'النقاط',
    tabShortTools: 'الأدوات',
    tabShortPractice: 'الكود',
    tabShortChat: 'الشات',
    tabShortExtensions: 'الإضافات',
    tabShortAccounts: 'المجتمع',
    tabShortAnnouncements: 'الإعلانات',
    tabShortSettings: 'الحساب',
    teacherQuickTools: 'أدوات إدارية إضافية',
    settingsTitle: 'إعدادات الحساب',
    settingsSubtitle: 'تخصيص الملف الشخصي، اللغة، المظهر، وأمان الحساب',
    profileSection: 'الملف الشخصي',
    displayName: 'الاسم الظاهر',
    uploadPhoto: 'رفع صورة',
    takePhoto: 'التقاط بالكاميرا',
    capturePhoto: 'التقاط الصورة',
    cancel: 'إلغاء',
    saveChanges: 'حفظ التغييرات',
    saving: 'جاري الحفظ...',
    preferencesSection: 'التفضيلات',
    languageLabel: 'لغة الواجهة',
    themeLabel: 'المظهر',
    darkMode: 'الوضع الليلي',
    lightMode: 'الوضع النهاري',
    securitySection: 'تغيير كلمة المرور',
    securitySessionTitle: 'الأمان والجلسة',
    securitySessionSubtitle: 'تحديث كلمة مرور الحساب وإدارة جلسة تسجيل الدخول الحالية',
    newPassword: 'كلمة المرور الجديدة',
    confirmPassword: 'تأكيد كلمة المرور',
    updatePassword: 'تحديث كلمة المرور',
    passwordMismatch: 'كلمتا المرور غير متطابقتين',
    passwordTooShort: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
    logout: 'تسجيل الخروج',
    signOutSubtitle: 'إنهاء الجلسة الحالية بأمان والعودة إلى شاشة الدخول',
    changeCover: 'تغيير الغلاف',
    uploadingCover: 'جاري رفع الغلاف...',
    changeAvatar: 'تغيير الصورة',
    coverUpdated: 'تم تحديث صورة الغلاف بنجاح',
    avatarUpdated: 'تم تحديث الصورة الشخصية بنجاح',
    coverColumnMissingHint: 'تم رفع الغلاف، يرجى تشغيل كود schema.sql المحدّث في Supabase لإضافة عمود cover_url',
    readonlyAccountHint: 'يتم التحكم في اسم المستخدم والصلاحية عبر سياسات الأمان',
    languageCycleHint: 'انقر للتبديل الانسيابي بين AR · EN · FR',
    editProfileAndAvatar: 'الملف الشخصي / تعديل الصورة',
    backLabel: 'رجوع',
    siteSettingsSection: 'إعدادات المنصة العامة',
    platformNameLabel: 'اسم المنصة',
    welcomeMessageLabel: 'رسالة الترحيب',
    allowChatImagesLabel: 'السماح للطلاب بإرسال الصور في الدردشة',
    createFolder: 'مجلد جديد',
    editFolder: 'تعديل المجلد',
    deleteFolder: 'حذف المجلد',
    deleteLesson: 'حذف الدرس',
    deleteFolderWarning: 'سيؤدي حذف هذا المجلد إلى حذف جميع الدروس بداخله أيضاً.',
    folderTitleLabel: 'عنوان المجلد',
    folderDescLabel: 'وصف مختصر',
    coverImageLabel: 'صورة الغلاف',
    uploadLessonPdf: 'رفع درس PDF',
    lessonTitleLabel: 'عنوان الدرس',
    lessonDescLabel: 'ملاحظات الدرس',
    selectPdfFile: 'اختر ملف PDF من جهازك',
    uploading: 'جاري الرفع...',
    deleting: 'جاري الحذف...',
    reorderHint: 'اسحب وأفلت لإعادة الترتيب',
    rename: 'تعديل',
    delete: 'حذف',
    confirmDelete: 'هل أنت متأكد من الحذف؟ لا يمكن التراجع عن هذا الإجراء.',
    onlyCreatorCanDelete: 'صاحب الإنشاء فقط يمكنه التعديل أو الحذف',
    deleteBlockedPermission: 'تعذر الحذف: ليست لديك صلاحية لحذف هذا العنصر (للمُنشئ أو المدير فقط).',
    editBlockedPermission: 'تعذر التعديل: ليست لديك صلاحية لتعديل هذا العنصر (للمُنشئ أو المدير فقط).',
    save: 'حفظ',
    addSoftware: 'إضافة برنامج',
    editSoftware: 'تعديل البرنامج',
    softwareName: 'اسم البرنامج',
    softwareVersion: 'الإصدار (اختياري)',
    softwareCategory: 'التصنيف',
    softwareDesc: 'الوصف وملاحظات التثبيت',
    softwareDownloadUrl: 'رابط التحميل',
    softwareImage: 'صورة أو شعار البرنامج',
    accountsTitle: 'إدارة حسابات الطلاب والأساتذة',
    accountsSubtitle: 'متابعة حالة الاتصال المباشرة، إنشاء حسابات جديدة، والتحكم بالصلاحيات',
    totalStudents: 'إجمالي الطلاب',
    activeToday: 'نشطون اليوم',
    totalLessonsStat: 'إجمالي الدروس',
    addAccount: 'إضافة حساب',
    searchUsersPlaceholder: 'ابحث بالاسم أو اسم المستخدم...',
    filterAll: 'الكل',
    filterActive: 'النشطون',
    filterInactive: 'المعطلون',
    statusActive: 'نشط',
    statusDisabled: 'معطل',
    resetPassword: 'إعادة تعيين كلمة المرور',
    disableAccount: 'تعطيل الحساب',
    enableAccount: 'تفعيل الحساب',
    deleteAccount: 'حذف الحساب',
    accountRole: 'الدور',
    classSection: 'القسم الدراسي',
    selectSectionPlaceholder: 'اختر القسم الدراسي...',
    customSectionLabel: 'أو أدخل قسماً مخصصاً',
    customSectionPlaceholder: 'مثال: TS Webo - المجموعة 1',
    sectionRequiredError: 'يرجى اختيار القسم الدراسي للتلميذ.',
    fullNamePlaceholder: 'الاسم الكامل للتلميذ',
    allSectionsFilter: 'جميع الأقسام',
    accountCreatedSuccess: 'تم إنشاء الحساب وحفظه في قاعدة البيانات بنجاح',
    actions: 'إجراءات',
    noAccountsFound: 'لا توجد حسابات مطابقة للعرض حالياً',
    refreshList: 'تحديث القائمة',
    gradesTitle: 'كشوفات النقاط والنتائج',
    gradesSubtitle: 'اطّلع على نقاط الاختبارات والفروض والتقييمات المنشورة بصيغة PDF',
    gradesManagerSubtitle: 'رفع وتنظيم كشوفات نقاط الاختبارات والفروض بصيغة PDF لجميع الطلاب أو لطالب محدد',
    uploadGradePdf: 'رفع كشف نقاط PDF',
    editGradePdf: 'تعديل كشف النقاط',
    gradeTitleLabel: 'عنوان الاختبار أو الفرض',
    gradeCategoryLabel: 'نوع التقييم',
    gradeCategoryExam: 'اختبار',
    gradeCategoryQuiz: 'فرض',
    gradeCategoryHomework: 'واجب منزلي',
    gradeCategoryProject: 'مشروع تطبيقي',
    gradeTargetLabel: 'المستفيد من الكشف',
    gradeTargetAll: 'جميع الطلاب (كشف عام)',
    gradeScoreLabel: 'ملخص النقطة أو الملاحظة (اختياري)',
    gradeNotesLabel: 'ملاحظات الأستاذ',
    noGradesTitle: 'لا توجد نقاط منشورة بعد',
    noGradesDesc: 'ستظهر هنا كشوفات نقاط الفروض والاختبارات فور نشرها من قِبل الأستاذ.',
    gradeAllFilter: 'الكل',
    gradeSharedLabel: 'كشف عام',
    gradePersonalLabel: 'كشف خاص بك',
  },
  en: {
    brandName: 'TS Webo',
    brandSubtitle: 'Web Development Academy',
    loginTitle: 'Sign in to TS Webo',
    loginSubtitle: 'Enter your username and password to access lessons and live coding practice',
    username: 'Username',
    usernamePlaceholder: 'Enter your username',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    signIn: 'Sign In',
    signingIn: 'Verifying...',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    invalidCredentials: 'Invalid username or password.',
    accountDisabled: 'This account has been disabled by the teacher.',
    supabaseMissingBanner: 'Supabase environment variables are not configured yet.',
    openSetupGuide: 'Setup & SQL Guide',
    setupGuideTitle: 'Supabase Database Setup',
    copySql: 'Copy SQL',
    copiedSql: 'Copied',
    close: 'Close',
    tabLessons: 'Lessons',
    tabGrades: 'Grades',
    tabAnnouncements: 'Software',
    tabPractice: 'Practice',
    tabChat: 'Chat',
    tabExtensions: 'Extensions',
    tabSettings: 'Settings',
    tabLessonsManager: 'Lessons Manager',
    tabGradesManager: 'Grades Manager',
    tabAnnouncementsManager: 'Announcements',
    tabAccounts: 'Accounts',
    roleTeacher: 'Teacher',
    roleAdmin: 'Admin',
    roleStudent: 'Student',
    searchPlaceholder: 'Search lessons, folders, tools...',
    searchShortcutHint: 'Ctrl+K',
    notifications: 'Notifications',
    noNotifications: 'No new notifications right now',
    markAllRead: 'Mark all read',
    markRead: 'Mark as read',
    deleteNotif: 'Delete notification',
    filterUnread: 'Unread',
    newLessonNotif: 'New Lesson',
    newAnnouncementNotif: 'New Software',
    newGradeNotif: 'New Grades',
    justNow: 'Just now',
    minutesAgo: '{n}m ago',
    hoursAgo: '{n}h ago',
    daysAgo: '{n}d ago',
    eventMessage: 'New Message',
    eventLesson: 'Lesson / Post',
    eventAnnouncement: 'Announcement',
    eventGrade: 'Grade Sheet',
    eventRegistration: 'New Registration',
    eventComment: 'Comment / Reply',
    eventContact: 'Contact Message',
    eventSupport: 'Support Request',
    eventSystem: 'System Activity',
    notifSettingsTitle: 'Notifications & Sound Engine',
    notifSettingsSubtitle: 'Customize real-time alerts, custom event sounds, volume, and background Web Push',
    masterNotifLabel: 'Enable real-time notifications',
    soundAlertsLabel: 'Enable notification sounds',
    soundVolumeLabel: 'Sound volume',
    soundPresetLabel: 'Sound tone',
    testSound: 'Test Sound',
    presetPulse: 'Message Pulse',
    presetChime: 'Lesson Chime',
    presetChord: 'Electric Chord',
    presetAlert: 'Admin Alert',
    browserPushTitle: 'Browser Web Push Status',
    pushStatusGranted: 'Permission Granted',
    pushStatusDenied: 'Blocked in Browser',
    pushStatusDefault: 'Permission Needed',
    pushStatusUnsupported: 'Unsupported Browser',
    pushServerReady: 'VAPID server configured for background push delivery',
    pushServerNotConfigured: 'VAPID keys not set on server yet (live in-app notifications active)',
    pushServerMissingHint: 'For background closed-tab Web Push, set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env and apply schema.sql.',
    enablePushBtn: 'Enable Notifications',
    disablePushBtn: 'Unsubscribe',
    testPushBtn: 'Test Push',
    testPushSentServer: 'Server Web Push test sent!',
    testPushSentLocal: 'Local browser test notification shown.',
    supportCardTitle: 'Contact Teacher / Support Request',
    supportCardSubtitle: 'Send a direct contact or support message that immediately alerts the teacher',
    supportCategoryLabel: 'Request Type',
    supportSubjectPlaceholder: 'Subject (e.g. Question about Lesson 3)',
    supportMessagePlaceholder: 'Describe your question or issue...',
    sendSupportBtn: 'Send Request',
    supportSentSuccess: 'Your message was sent and the teacher has been notified!',
    quickSettingsTitle: 'Quick Controls',
    muteSoundsQuick: 'Mute Notification Sounds',
    unmuteSoundsQuick: 'Unmute Notification Sounds',
    openNotifSettings: 'Notification & Sound Settings',
    openAccountSettings: 'Account & Profile Settings',
    offlineBanner: 'Offline Mode — Using locally cached shell',
    installApp: 'Install App',
    installIOS: 'Install on iOS',
    continueWhereLeftOff: 'Continue where you left off',
    continueReading: 'Resume Reading',
    foldersTitle: 'Lesson Library',
    foldersSubtitle: 'Open any module folder to browse ordered PDF lessons and study inline',
    lessonsCount: 'lessons',
    viewsCount: 'views',
    backToFolders: 'Back to folders',
    downloadPdf: 'Download PDF',
    openInNewTab: 'Open PDF',
    googleViewerMode: 'Google Viewer',
    directPdfMode: 'Blob Viewer',
    loadingPdf: 'Loading PDF file...',
    pdfFallbackHint: 'If preview is restricted on mobile, open in a new tab or download PDF',
    googleViewerHint: 'Rendered via Google Docs Viewer for cross-browser compatibility',
    selectLessonPrompt: 'Select a lesson from the list to open it here',
    noFoldersTitle: 'No lesson folders yet',
    noFoldersDesc: 'Course folders will appear here once your teacher publishes them.',
    noLessonsTitle: 'This folder is empty',
    noLessonsDesc: 'No PDF lessons have been uploaded into this folder yet.',
    pagesCountLabel: 'pages',
    pageSingularLabel: 'page',
    pageOfLabel: 'Page {current} of {total}',
    readBookLabel: 'Read Lesson',
    downloadShortLabel: 'Download',
    moreActions: 'More actions',
    moveUpLabel: 'Move up',
    moveDownLabel: 'Move down',
    pageReadingMode: 'Page-by-Page',
    scrollReadingMode: 'Vertical Scroll',
    zoomInLabel: 'Zoom in',
    zoomOutLabel: 'Zoom out',
    thumbnailsToggle: 'Pages',
    prevPageLabel: 'Previous page',
    nextPageLabel: 'Next page',
    ebookModeLabel: 'E-Book Reader',
    announcementsTitle: 'Recommended Software & Tools',
    announcementsSubtitle: 'Curated tools and software shared by your teacher with direct download links',
    downloadNow: 'Download',
    noAnnouncementsTitle: 'No software announcements yet',
    noAnnouncementsDesc: 'Tools and software links shared by the teacher will appear here.',
    playgroundTitle: 'Live Code Playground',
    playgroundSubtitle: 'Write HTML, CSS, and JavaScript with instant sandboxed preview — local only, unlimited',
    runCode: 'Run',
    resetCode: 'Reset',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    downloadHtml: 'Export .html',
    snippets: 'Saved Snippets',
    saveSnippet: 'Save Snippet',
    snippetNamePlaceholder: 'Snippet title (e.g. Profile Card)',
    loadSnippet: 'Load',
    deleteSnippet: 'Delete',
    noSnippets: 'No saved snippets yet',
    codeView: 'Code',
    splitView: 'Split',
    previewView: 'Preview',
    autoRunLabel: 'Auto-Run',
    formatCode: 'Format',
    consoleTitle: 'Console',
    clearConsole: 'Clear',
    noConsoleLogs: 'No console output or runtime errors yet.',
    starterTemplates: 'Starter Templates',
    templateGlassCard: 'Glass Card',
    templateCounter: 'Interactive Counter',
    templateTodo: 'DOM Todo',
    updateSnippet: 'Update Snippet',
    viewportFull: 'Full',
    viewportMobile: 'Mobile',
    noSearchResults: 'No matching results found',
    shortcutsHint: 'Ctrl+Enter to Run · Ctrl+S to Save',
    pasteAndRun: 'Paste & Run',
    desktopPasteCode: 'Paste Code',
    pastePermissionHint: 'Use Ctrl+V (or Cmd+V) to paste code directly inside the editor',
    pastedAndUpdated: 'Code pasted and preview updated',
    devicePhone: 'Phone',
    deviceTablet: 'Tablet',
    deviceDesktop: 'Desktop',
    orientationPortrait: 'Portrait',
    orientationLandscape: 'Landscape',
    zoomFit: 'Fit',
    reloadPreview: 'Reload',
    layoutStacked: 'Stacked',
    smartPasteLabel: 'Smart Paste',
    smartPastedSplit: 'Auto-split full HTML into HTML, CSS & JS tabs',
    livePreviewStage: 'Live Preview',
    saveProjectBtn: 'Save',
    extTitle: 'Extensions · Smart Lesson Scanner',
    extSubtitle: 'Snap a board, notebook, or textbook page to convert it into a structured visual study sheet with clean code blocks',
    extOpenCamera: 'Scan with Camera',
    extUploadImage: 'Upload Lesson Image',
    extCaptureFrame: 'Capture Photo',
    extRetakeOrClear: 'Replace Image',
    extOutputLangLabel: 'Study Note Language',
    extSwitchLangHint: 'Regenerate in:',
    extGenerateBtn: 'Scan & Build Study Sheet',
    extGeneratingBtn: 'Analyzing & formatting lesson...',
    extGeneratingHint: 'Extracting notes, fixing syntax, and organizing visual sections...',
    extDropHint: 'Drop a lesson image here or choose Camera / Upload',
    extEmptyTitle: 'Your Visual Study Sheet Appears Here',
    extEmptyDesc: 'Capture or upload a clear lesson photo to generate numbered sections, highlighted terms, callouts, and formatted code.',
    extCopyNote: 'Copy Notes',
    extCopiedNote: 'Copied',
    extDownloadHtml: 'Download Sheet',
    extPrintPdf: 'Print / PDF',
    extSaveNote: 'Save to My Notes',
    extSavedNote: 'Saved',
    extSavedNotesTitle: 'Saved Study Sheets',
    extNoSavedNotes: 'No saved study sheets yet.',
    extDeleteSavedNote: 'Delete sheet',
    extKeyTakeaways: 'Key Takeaways',
    extScanSuccess: 'Lesson scanned and formatted into a visual study sheet!',
    extScanErrorFallback: 'Could not scan this image right now. Please check the error details and try again.',
    extErrMissingKey: 'Gemini API key is not configured on the server yet. Add GEMINI_API_KEY in environment secrets.',
    extErrInvalidKey: 'The configured Gemini API key is invalid or unauthorized. Please check your GEMINI_API_KEY.',
    extErrModel: 'The selected Gemini Vision model is currently unavailable or unsupported for this API key.',
    extErrAuth: 'Your session expired or is unauthorized. Please sign in again and retry.',
    extErrImage: 'The uploaded image format or payload could not be processed. Please upload a valid JPEG, PNG, or WebP image.',
    extErrQuota: 'Gemini API quota limit reached temporarily. Please wait a moment and try again.',
    extErrNetwork: 'Network error while reaching Gemini AI. Please check your connection and try again.',
    extErrUnreadable: 'Could not extract structured study content from the response. Try a sharper, well-lit image.',
    extErrServerPrefix: 'Server error while scanning lesson',
    extCameraError: 'Unable to open live camera. Try uploading an image instead.',
    extAiPoweredBadge: 'AI Powered',
    extUploadReadyLabel: 'Image Ready to Scan',
    extStepReading: 'Reading image...',
    extStepHandwriting: 'Analyzing handwriting & code...',
    extStepFixing: 'Fixing syntax & errors...',
    extStepFormatting: 'Formatting study sheet...',
    chatTitle: 'Class Group Chat',
    chatSubtitle: 'Real-time discussion with your teacher and classmates, including image sharing and replies',
    onlineNow: 'Online now',
    offlineStatus: 'Offline',
    lastSeen: 'Last seen',
    messagePlaceholder: 'Write a message...',
    send: 'Send',
    replyTo: 'Replying to',
    cancelReply: 'Cancel',
    uploadImage: 'Attach image',
    deleteMessage: 'Delete message',
    noMessagesTitle: 'Start the conversation',
    noMessagesDesc: 'Ask a question or share progress in real time with the class.',
    editMessage: 'Edit',
    editedTag: 'edited',
    pinMessage: 'Pin message',
    unpinMessage: 'Unpin',
    pinnedMessagesLabel: 'Pinned Message',
    shareCodeSnippet: 'Share Code Snippet',
    codeLanguageLabel: 'Language',
    codeCaptionPlaceholder: 'Short note about this snippet (optional)',
    codeContentPlaceholder: 'Paste or write your code here...',
    sendCodeSnippet: 'Send Snippet',
    copyCode: 'Copy Code',
    copiedCode: 'Copied',
    onlineUsersTitle: 'Online Members',
    typingSingle: 'is typing...',
    typingMultiple: 'are typing...',
    scrollToBottom: 'Scroll to bottom',
    dropImageHint: 'Drop image here to attach to chat',
    reactWithEmoji: 'React',
    quotedMessageMissing: 'Deleted message',
    recordVoice: 'Record voice message',
    cancelRecording: 'Cancel recording',
    sendVoice: 'Send voice',
    recordingLabel: 'Recording...',
    uploadingVoice: 'Uploading voice...',
    micPermissionDenied: 'Microphone permission denied. Allow Microphone access in browser site settings, or open the app in a standalone tab outside restricted preview iframes.',
    micInsecureContext: 'Voice recording requires a secure HTTPS connection. Please open the platform over HTTPS.',
    micIframeBlockedHint: 'Allow Microphone in your browser site settings (address bar lock icon), or open this page in a new tab outside the preview iframe.',
    micNotFound: 'No working microphone was detected, or it is currently in use by another app.',
    micUnsupported: 'Voice recording is not supported in this browser.',
    voiceMessageLabel: 'Voice message',
    loadOlderMessages: 'Load older messages',
    loadingOlderMessages: 'Loading...',
    tabShortLessons: 'Lessons',
    tabShortGrades: 'Grades',
    tabShortTools: 'Tools',
    tabShortPractice: 'Code',
    tabShortChat: 'Chat',
    tabShortExtensions: 'Tools+',
    tabShortAccounts: 'Members',
    tabShortAnnouncements: 'Updates',
    tabShortSettings: 'Account',
    teacherQuickTools: 'More Teacher Tools',
    settingsTitle: 'Account Settings',
    settingsSubtitle: 'Manage your avatar, display name, language, theme, and password',
    profileSection: 'Profile',
    displayName: 'Display Name',
    uploadPhoto: 'Upload Photo',
    takePhoto: 'Use Camera',
    capturePhoto: 'Capture Photo',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    saving: 'Saving...',
    preferencesSection: 'Preferences',
    languageLabel: 'Interface Language',
    themeLabel: 'Appearance',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    securitySection: 'Change Password',
    securitySessionTitle: 'Security & Session',
    securitySessionSubtitle: 'Update your account credentials and manage your active session',
    newPassword: 'New Password',
    confirmPassword: 'Confirm Password',
    updatePassword: 'Update Password',
    passwordMismatch: 'Passwords do not match',
    passwordTooShort: 'Password must be at least 6 characters',
    logout: 'Sign Out',
    signOutSubtitle: 'Safely close your current session and return to the sign-in screen',
    changeCover: 'Change Cover',
    uploadingCover: 'Uploading cover...',
    changeAvatar: 'Change Photo',
    coverUpdated: 'Cover banner updated successfully',
    avatarUpdated: 'Profile photo updated successfully',
    coverColumnMissingHint: 'Cover uploaded; run the updated schema.sql in Supabase to add cover_url column',
    readonlyAccountHint: 'Username and role are protected by database security policies',
    languageCycleHint: 'Tap to cycle smoothly through AR · EN · FR',
    editProfileAndAvatar: 'Profile & Avatar',
    backLabel: 'Back',
    siteSettingsSection: 'Platform Settings',
    platformNameLabel: 'Platform Name',
    welcomeMessageLabel: 'Welcome Banner',
    allowChatImagesLabel: 'Allow students to upload images in chat',
    createFolder: 'New Folder',
    editFolder: 'Edit Folder',
    deleteFolder: 'Delete Folder',
    deleteLesson: 'Delete Lesson',
    deleteFolderWarning: 'Deleting this folder will also remove all lessons inside it.',
    folderTitleLabel: 'Folder Title',
    folderDescLabel: 'Short Description',
    coverImageLabel: 'Cover Image',
    uploadLessonPdf: 'Upload PDF Lesson',
    lessonTitleLabel: 'Lesson Title',
    lessonDescLabel: 'Lesson Notes',
    selectPdfFile: 'Choose PDF file',
    uploading: 'Uploading...',
    deleting: 'Deleting...',
    reorderHint: 'Drag and drop to reorder',
    rename: 'Edit',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this item? This action cannot be undone.',
    onlyCreatorCanDelete: 'Only the creator can delete this',
    deleteBlockedPermission: 'Deletion blocked: only the creator or an admin can delete this item.',
    editBlockedPermission: 'Edit blocked: only the creator or an admin can edit this item.',
    save: 'Save',
    addSoftware: 'Add Software',
    editSoftware: 'Edit Software',
    softwareName: 'Software Name',
    softwareVersion: 'Version (optional)',
    softwareCategory: 'Category',
    softwareDesc: 'Description & setup notes',
    softwareDownloadUrl: 'Download URL',
    softwareImage: 'Cover / Icon Image',
    accountsTitle: 'Accounts & Presence',
    accountsSubtitle: 'Monitor live online status, create student or teacher accounts, and manage access',
    totalStudents: 'Total Students',
    activeToday: 'Active Today',
    totalLessonsStat: 'Total Lessons',
    addAccount: 'Add Account',
    searchUsersPlaceholder: 'Search by name or username...',
    filterAll: 'All',
    filterActive: 'Active',
    filterInactive: 'Disabled',
    statusActive: 'Active',
    statusDisabled: 'Disabled',
    resetPassword: 'Reset Password',
    disableAccount: 'Disable',
    enableAccount: 'Enable',
    deleteAccount: 'Delete',
    accountRole: 'Role',
    classSection: 'Class Section',
    selectSectionPlaceholder: 'Select class section...',
    customSectionLabel: 'Or enter custom section',
    customSectionPlaceholder: 'e.g. TS Webo - Group A',
    sectionRequiredError: 'Please select a class section for the student.',
    fullNamePlaceholder: 'Student full name',
    allSectionsFilter: 'All Sections',
    accountCreatedSuccess: 'Account created and saved to Supabase successfully',
    actions: 'Actions',
    noAccountsFound: 'No matching accounts available',
    refreshList: 'Refresh List',
    gradesTitle: 'Exam & Quiz Grades',
    gradesSubtitle: 'Review your published exam, quiz, and assignment PDF score sheets',
    gradesManagerSubtitle: 'Upload and manage exam, quiz, and assignment PDF score sheets for the class or individual students',
    uploadGradePdf: 'Upload Grade PDF',
    editGradePdf: 'Edit Grade Sheet',
    gradeTitleLabel: 'Exam / Assignment Title',
    gradeCategoryLabel: 'Assessment Type',
    gradeCategoryExam: 'Exam',
    gradeCategoryQuiz: 'Quiz / Test',
    gradeCategoryHomework: 'Assignment',
    gradeCategoryProject: 'Project',
    gradeTargetLabel: 'Visibility / Student',
    gradeTargetAll: 'All Students (Class Sheet)',
    gradeScoreLabel: 'Score Summary (optional)',
    gradeNotesLabel: 'Teacher Notes',
    noGradesTitle: 'No grade sheets published yet',
    noGradesDesc: 'Exam and assignment PDF results will appear here once uploaded by your teacher.',
    gradeAllFilter: 'All',
    gradeSharedLabel: 'Class Sheet',
    gradePersonalLabel: 'Personal',
  },
  fr: {
    brandName: 'TS Webo',
    brandSubtitle: 'Académie de Développement Web',
    loginTitle: 'Connexion à TS Webo',
    loginSubtitle: 'Entrez votre nom d’utilisateur et mot de passe pour accéder aux cours et au studio de code',
    username: 'Nom d’utilisateur',
    usernamePlaceholder: 'Entrez votre nom d’utilisateur',
    password: 'Mot de passe',
    passwordPlaceholder: 'Entrez votre mot de passe',
    signIn: 'Se connecter',
    signingIn: 'Vérification...',
    showPassword: 'Afficher',
    hidePassword: 'Masquer',
    invalidCredentials: 'Nom d’utilisateur ou mot de passe incorrect.',
    accountDisabled: 'Ce compte a été désactivé par l’enseignant.',
    supabaseMissingBanner: 'Les variables Supabase ne sont pas encore configurées.',
    openSetupGuide: 'Guide SQL & Config',
    setupGuideTitle: 'Configuration Supabase',
    copySql: 'Copier le SQL',
    copiedSql: 'Copié',
    close: 'Fermer',
    tabLessons: 'Cours',
    tabGrades: 'Notes',
    tabAnnouncements: 'Logiciels',
    tabPractice: 'Pratique',
    tabChat: 'Chat',
    tabExtensions: 'Extensions',
    tabSettings: 'Paramètres',
    tabLessonsManager: 'Gestion Cours',
    tabGradesManager: 'Gestion Notes',
    tabAnnouncementsManager: 'Annonces',
    tabAccounts: 'Comptes',
    roleTeacher: 'Enseignant',
    roleAdmin: 'Admin',
    roleStudent: 'Étudiant',
    searchPlaceholder: 'Rechercher cours, dossiers, logiciels...',
    searchShortcutHint: 'Ctrl+K',
    notifications: 'Notifications',
    noNotifications: 'Aucune nouvelle notification',
    markAllRead: 'Tout marquer lu',
    markRead: 'Marquer comme lu',
    deleteNotif: 'Supprimer',
    filterUnread: 'Non lues',
    newLessonNotif: 'Nouveau cours',
    newAnnouncementNotif: 'Nouveau logiciel',
    newGradeNotif: 'Nouvelles notes',
    justNow: 'À l’instant',
    minutesAgo: 'il y a {n} min',
    hoursAgo: 'il y a {n} h',
    daysAgo: 'il y a {n} j',
    eventMessage: 'Nouveau message',
    eventLesson: 'Cours / Publication',
    eventAnnouncement: 'Annonce / Outil',
    eventGrade: 'Relevé de notes',
    eventRegistration: 'Nouvelle inscription',
    eventComment: 'Commentaire / Réponse',
    eventContact: 'Formulaire contact',
    eventSupport: 'Demande support',
    eventSystem: 'Activité système',
    notifSettingsTitle: 'Notifications & Moteur Audio',
    notifSettingsSubtitle: 'Gérez les alertes en temps réel, les sons par événement et les notifications Web Push',
    masterNotifLabel: 'Activer les notifications en temps réel',
    soundAlertsLabel: 'Activer les alertes sonores',
    soundVolumeLabel: 'Volume sonore',
    soundPresetLabel: 'Tonalité',
    testSound: 'Tester le son',
    presetPulse: 'Impulsion Message',
    presetChime: 'Carillon Cours',
    presetChord: 'Accord Électrique',
    presetAlert: 'Alerte Admin',
    browserPushTitle: 'État Web Push du navigateur',
    pushStatusGranted: 'Autorisé',
    pushStatusDenied: 'Bloqué dans le navigateur',
    pushStatusDefault: 'Autorisation requise',
    pushStatusUnsupported: 'Non pris en charge',
    pushServerReady: 'Serveur VAPID prêt pour les notifications en arrière-plan',
    pushServerNotConfigured: 'Clés VAPID non configurées (notifications en direct actives)',
    pushServerMissingHint: 'Pour les notifications onglet fermé, configurez VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY et SUPABASE_SERVICE_ROLE_KEY.',
    enablePushBtn: 'Activer les notifications',
    disablePushBtn: 'Désactiver Push',
    testPushBtn: 'Tester Push',
    testPushSentServer: 'Notification Push serveur envoyée !',
    testPushSentLocal: 'Notification navigateur locale affichée.',
    supportCardTitle: 'Contacter l’enseignant / Support',
    supportCardSubtitle: 'Envoyez un message ou une demande d’aide qui alerte immédiatement l’enseignant',
    supportCategoryLabel: 'Type de demande',
    supportSubjectPlaceholder: 'Sujet (ex. Question sur le cours 3)',
    supportMessagePlaceholder: 'Décrivez votre demande ici...',
    sendSupportBtn: 'Envoyer',
    supportSentSuccess: 'Message envoyé et enseignant notifié !',
    quickSettingsTitle: 'Contrôles rapides',
    muteSoundsQuick: 'Couper les sons',
    unmuteSoundsQuick: 'Activer les sons',
    openNotifSettings: 'Paramètres Notifications & Sons',
    openAccountSettings: 'Paramètres du compte',
    offlineBanner: 'Mode hors ligne — Cache local actif',
    installApp: 'Installer l’app',
    installIOS: 'Installer sur iOS',
    continueWhereLeftOff: 'Reprendre la lecture',
    continueReading: 'Continuer',
    foldersTitle: 'Bibliothèque de cours',
    foldersSubtitle: 'Ouvrez un dossier pour consulter les cours PDF dans l’ordre défini',
    lessonsCount: 'cours',
    viewsCount: 'vues',
    backToFolders: 'Retour aux dossiers',
    downloadPdf: 'Télécharger PDF',
    openInNewTab: 'Ouvrir le PDF',
    googleViewerMode: 'Google Viewer',
    directPdfMode: 'Lecteur direct',
    loadingPdf: 'Chargement du fichier PDF...',
    pdfFallbackHint: 'Si l’aperçu est bloqué sur mobile, ouvrez-le dans un nouvel onglet ou téléchargez-le',
    googleViewerHint: 'Affiché via Google Docs Viewer pour une compatibilité maximale',
    selectLessonPrompt: 'Sélectionnez un cours dans la liste pour le lire ici',
    noFoldersTitle: 'Aucun dossier de cours',
    noFoldersDesc: 'Les dossiers apparaîtront ici dès leur publication par l’enseignant.',
    noLessonsTitle: 'Ce dossier est vide',
    noLessonsDesc: 'Aucun fichier PDF n’a encore été ajouté à ce dossier.',
    pagesCountLabel: 'pages',
    pageSingularLabel: 'page',
    pageOfLabel: 'Page {current} sur {total}',
    readBookLabel: 'Lire la leçon',
    downloadShortLabel: 'Télécharger',
    moreActions: 'Plus d’actions',
    moveUpLabel: 'Monter',
    moveDownLabel: 'Descendre',
    pageReadingMode: 'Page par page',
    scrollReadingMode: 'Défilement continu',
    zoomInLabel: 'Zoomer',
    zoomOutLabel: 'Dézoomer',
    thumbnailsToggle: 'Pages',
    prevPageLabel: 'Page précédente',
    nextPageLabel: 'Page suivante',
    ebookModeLabel: 'Lecteur E-Book',
    announcementsTitle: 'Logiciels & Outils recommandés',
    announcementsSubtitle: 'Outils partagés par votre enseignant avec liens de téléchargement directs',
    downloadNow: 'Télécharger',
    noAnnouncementsTitle: 'Aucune annonce publiée',
    noAnnouncementsDesc: 'Les logiciels recommandés apparaîtront ici.',
    playgroundTitle: 'Studio de Code en Direct',
    playgroundSubtitle: 'Éditez HTML, CSS et JavaScript avec aperçu instantané — 100% local et illimité',
    runCode: 'Exécuter',
    resetCode: 'Réinitialiser',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Réduire',
    downloadHtml: 'Exporter .html',
    snippets: 'Mes extraits',
    saveSnippet: 'Enregistrer',
    snippetNamePlaceholder: 'Nom du projet',
    loadSnippet: 'Charger',
    deleteSnippet: 'Supprimer',
    noSnippets: 'Aucun extrait enregistré',
    codeView: 'Code',
    splitView: 'Divisé',
    previewView: 'Aperçu',
    autoRunLabel: 'Auto-Exécution',
    formatCode: 'Formater',
    consoleTitle: 'Console',
    clearConsole: 'Vider',
    noConsoleLogs: 'Aucune sortie console ou erreur pour le moment.',
    starterTemplates: 'Modèles de départ',
    templateGlassCard: 'Carte Verre',
    templateCounter: 'Compteur Interactif',
    templateTodo: 'Tâches DOM',
    updateSnippet: 'Mettre à jour',
    viewportFull: 'Plein',
    viewportMobile: 'Mobile',
    noSearchResults: 'Aucun résultat trouvé',
    shortcutsHint: 'Ctrl+Entrée Exécuter · Ctrl+S Enregistrer',
    pasteAndRun: 'Coller & Tester',
    desktopPasteCode: 'Coller code',
    pastePermissionHint: 'Utilisez Ctrl+V (ou Cmd+V) pour coller directement dans l’éditeur',
    pastedAndUpdated: 'Code collé et aperçu mis à jour',
    devicePhone: 'Téléphone',
    deviceTablet: 'Tablette',
    deviceDesktop: 'Bureau',
    orientationPortrait: 'Portrait',
    orientationLandscape: 'Paysage',
    zoomFit: 'Ajuster',
    reloadPreview: 'Recharger',
    layoutStacked: 'Empilé',
    smartPasteLabel: 'Coller code',
    smartPastedSplit: 'HTML complet réparti en HTML, CSS et JS',
    livePreviewStage: 'Aperçu en direct',
    saveProjectBtn: 'Enregistrer',
    extTitle: 'Extensions · Scanner de Cours Intelligent',
    extSubtitle: 'Photographiez un tableau ou cahier pour le transformer en fiche de révision visuelle structurée avec blocs de code',
    extOpenCamera: 'Scanner via Caméra',
    extUploadImage: 'Importer une image',
    extCaptureFrame: 'Capturer la photo',
    extRetakeOrClear: 'Changer l’image',
    extOutputLangLabel: 'Langue de la fiche',
    extSwitchLangHint: 'Régénérer en :',
    extGenerateBtn: 'Analyser & Créer la Fiche',
    extGeneratingBtn: 'Analyse et mise en forme...',
    extGeneratingHint: 'Extraction du cours, correction du code et création des sections visuelles...',
    extDropHint: 'Déposez une photo du cours ici ou utilisez Caméra / Importer',
    extEmptyTitle: 'Votre Fiche Visuelle Apparaîtra Ici',
    extEmptyDesc: 'Prenez ou importez une photo nette pour obtenir des sections numérotées, termes clés, encadrés et blocs de code.',
    extCopyNote: 'Copier',
    extCopiedNote: 'Copié',
    extDownloadHtml: 'Télécharger',
    extPrintPdf: 'Imprimer / PDF',
    extSaveNote: 'Enregistrer',
    extSavedNote: 'Enregistré',
    extSavedNotesTitle: 'Fiches enregistrées',
    extNoSavedNotes: 'Aucune fiche enregistrée pour le moment.',
    extDeleteSavedNote: 'Supprimer la fiche',
    extKeyTakeaways: 'Points Clés à Retenir',
    extScanSuccess: 'Cours analysé et transformé en fiche visuelle avec succès !',
    extScanErrorFallback: 'Impossible d’analyser cette image pour le moment. Vérifiez les détails ci-dessous.',
    extErrMissingKey: 'La clé Gemini API n’est pas encore configurée sur le serveur (GEMINI_API_KEY).',
    extErrInvalidKey: 'La clé Gemini API est invalide ou refusée. Veuillez vérifier votre configuration.',
    extErrModel: 'Le modèle Gemini Vision sélectionné est indisponible ou non pris en charge.',
    extErrAuth: 'Votre session a expiré ou n’est pas autorisée. Reconnectez-vous puis réessayez.',
    extErrImage: 'Le format ou les données de l’image sont invalides. Utilisez un fichier JPEG, PNG ou WebP valide.',
    extErrQuota: 'Quota Gemini API temporairement atteint. Veuillez patienter un instant.',
    extErrNetwork: 'Erreur réseau lors de la connexion à Gemini AI. Vérifiez votre connexion.',
    extErrUnreadable: 'Impossible d’extraire un contenu structuré depuis la réponse. Essayez une photo plus nette.',
    extErrServerPrefix: 'Erreur serveur lors de l’analyse',
    extCameraError: 'Caméra directe indisponible. Utilisez l’importation d’image.',
    extAiPoweredBadge: 'AI Powered',
    extUploadReadyLabel: 'Image prête à scanner',
    extStepReading: 'Lecture de l’image...',
    extStepHandwriting: 'Analyse de l’écriture et du code...',
    extStepFixing: 'Correction de la syntaxe...',
    extStepFormatting: 'Mise en forme de la fiche...',
    chatTitle: 'Discussion de classe',
    chatSubtitle: 'Messagerie en temps réel avec l’enseignant et les étudiants',
    onlineNow: 'En ligne',
    offlineStatus: 'Hors ligne',
    lastSeen: 'Vu',
    messagePlaceholder: 'Écrire un message...',
    send: 'Envoyer',
    replyTo: 'Réponse à',
    cancelReply: 'Annuler',
    uploadImage: 'Joindre image',
    deleteMessage: 'Supprimer',
    noMessagesTitle: 'Démarrez la discussion',
    noMessagesDesc: 'Posez une question ou partagez votre avancement en direct.',
    editMessage: 'Modifier',
    editedTag: 'modifiée',
    pinMessage: 'Épingler',
    unpinMessage: 'Désépingler',
    pinnedMessagesLabel: 'Message épinglé',
    shareCodeSnippet: 'Partager un extrait de code',
    codeLanguageLabel: 'Langage',
    codeCaptionPlaceholder: 'Description courte (optionnel)',
    codeContentPlaceholder: 'Collez ou écrivez votre code ici...',
    sendCodeSnippet: 'Envoyer le code',
    copyCode: 'Copier le code',
    copiedCode: 'Copié',
    onlineUsersTitle: 'Membres en ligne',
    typingSingle: 'écrit...',
    typingMultiple: 'écrivent...',
    scrollToBottom: 'Aller en bas',
    dropImageHint: 'Déposez l’image ici pour l’envoyer',
    reactWithEmoji: 'Réagir',
    quotedMessageMissing: 'Message supprimé',
    recordVoice: 'Enregistrer un message vocal',
    cancelRecording: 'Annuler l’enregistrement',
    sendVoice: 'Envoyer le vocal',
    recordingLabel: 'Enregistrement...',
    uploadingVoice: 'Envoi vocal...',
    micPermissionDenied: 'Accès au microphone refusé. Autorisez le microphone dans les paramètres du site du navigateur ou ouvrez l’application dans un onglet indépendant.',
    micInsecureContext: 'L’enregistrement vocal nécessite une connexion sécurisée HTTPS.',
    micIframeBlockedHint: 'Autorisez le microphone via les paramètres du site dans la barre d’adresse, ou ouvrez la page dans un nouvel onglet hors de l’aperçu intégré.',
    micNotFound: 'Aucun microphone disponible détecté, ou il est utilisé par une autre application.',
    micUnsupported: 'L’enregistrement vocal n’est pas pris en charge ici.',
    voiceMessageLabel: 'Message vocal',
    loadOlderMessages: 'Charger d’anciens messages',
    loadingOlderMessages: 'Chargement...',
    tabShortLessons: 'Cours',
    tabShortGrades: 'Notes',
    tabShortTools: 'Outils',
    tabShortPractice: 'Code',
    tabShortChat: 'Chat',
    tabShortExtensions: 'Extras',
    tabShortAccounts: 'Membres',
    tabShortAnnouncements: 'Annonces',
    tabShortSettings: 'Compte',
    teacherQuickTools: 'Outils enseignant',
    settingsTitle: 'Paramètres du compte',
    settingsSubtitle: 'Photo de profil, nom, langue, thème et mot de passe',
    profileSection: 'Profil',
    displayName: 'Nom affiché',
    uploadPhoto: 'Importer photo',
    takePhoto: 'Caméra',
    capturePhoto: 'Capturer',
    cancel: 'Annuler',
    saveChanges: 'Enregistrer',
    saving: 'Enregistrement...',
    preferencesSection: 'Préférences',
    languageLabel: 'Langue',
    themeLabel: 'Thème',
    darkMode: 'Mode sombre',
    lightMode: 'Mode clair',
    securitySection: 'Mot de passe',
    securitySessionTitle: 'Sécurité & Session',
    securitySessionSubtitle: 'Mettez à jour votre mot de passe et gérez votre session active',
    newPassword: 'Nouveau mot de passe',
    confirmPassword: 'Confirmer le mot de passe',
    updatePassword: 'Mettre à jour',
    passwordMismatch: 'Les mots de passe ne correspondent pas',
    passwordTooShort: 'Minimum 6 caractères requis',
    logout: 'Déconnexion',
    signOutSubtitle: 'Fermer votre session en toute sécurité et revenir à l’écran de connexion',
    changeCover: 'Changer la bannière',
    uploadingCover: 'Envoi en cours...',
    changeAvatar: 'Changer la photo',
    coverUpdated: 'Bannière de couverture mise à jour',
    avatarUpdated: 'Photo de profil mise à jour',
    coverColumnMissingHint: 'Bannière envoyée ; exécutez schema.sql mis à jour dans Supabase pour la colonne cover_url',
    readonlyAccountHint: 'Le nom d’utilisateur et le rôle sont protégés par les règles RLS',
    languageCycleHint: 'Appuyez pour basculer entre AR · EN · FR',
    editProfileAndAvatar: 'Profil et photo',
    backLabel: 'Retour',
    siteSettingsSection: 'Paramètres de la plateforme',
    platformNameLabel: 'Nom de la plateforme',
    welcomeMessageLabel: 'Message d’accueil',
    allowChatImagesLabel: 'Autoriser les images des étudiants dans le chat',
    createFolder: 'Nouveau dossier',
    editFolder: 'Modifier dossier',
    deleteFolder: 'Supprimer dossier',
    deleteLesson: 'Supprimer le cours',
    deleteFolderWarning: 'La suppression de ce dossier supprimera également tous les cours à l’intérieur.',
    folderTitleLabel: 'Titre du dossier',
    folderDescLabel: 'Description courte',
    coverImageLabel: 'Image de couverture',
    uploadLessonPdf: 'Ajouter un cours PDF',
    lessonTitleLabel: 'Titre du cours',
    lessonDescLabel: 'Notes du cours',
    selectPdfFile: 'Choisir un fichier PDF',
    uploading: 'Envoi...',
    deleting: 'Suppression...',
    reorderHint: 'Glisser-déposer pour réordonner',
    rename: 'Modifier',
    delete: 'Supprimer',
    confirmDelete: 'Confirmer la suppression ? Action irréversible.',
    onlyCreatorCanDelete: 'Seul le créateur peut modifier ou supprimer ceci',
    deleteBlockedPermission: 'Suppression refusée : seul le créateur ou un administrateur peut supprimer cet élément.',
    editBlockedPermission: 'Modification refusée : seul le créateur ou un administrateur peut modifier cet élément.',
    save: 'Enregistrer',
    addSoftware: 'Ajouter logiciel',
    editSoftware: 'Modifier logiciel',
    softwareName: 'Nom du logiciel',
    softwareVersion: 'Version (optionnel)',
    softwareCategory: 'Catégorie',
    softwareDesc: 'Description et notes',
    softwareDownloadUrl: 'Lien de téléchargement',
    softwareImage: 'Image / Icône',
    accountsTitle: 'Gestion des comptes',
    accountsSubtitle: 'Suivi de présence en direct, création de comptes et gestion des accès',
    totalStudents: 'Total étudiants',
    activeToday: 'Actifs aujourd’hui',
    totalLessonsStat: 'Total cours',
    addAccount: 'Nouveau compte',
    searchUsersPlaceholder: 'Rechercher par nom ou identifiant...',
    filterAll: 'Tous',
    filterActive: 'Actifs',
    filterInactive: 'Désactivés',
    statusActive: 'Actif',
    statusDisabled: 'Désactivé',
    resetPassword: 'Réinitialiser mot de passe',
    disableAccount: 'Désactiver',
    enableAccount: 'Activer',
    deleteAccount: 'Supprimer',
    accountRole: 'Rôle',
    classSection: 'Section / Classe',
    selectSectionPlaceholder: 'Choisir une section...',
    customSectionLabel: 'Ou saisir une section',
    customSectionPlaceholder: 'ex. TS Webo - Groupe 1',
    sectionRequiredError: 'Veuillez sélectionner une section pour l’étudiant.',
    fullNamePlaceholder: 'Nom complet de l’étudiant',
    allSectionsFilter: 'Toutes les sections',
    accountCreatedSuccess: 'Compte créé et enregistré avec succès dans Supabase',
    actions: 'Actions',
    noAccountsFound: 'Aucun compte disponible ou correspondant',
    refreshList: 'Actualiser la liste',
    gradesTitle: 'Notes & Résultats',
    gradesSubtitle: 'Consultez les relevés de notes d’examens et de devoirs publiés en PDF',
    gradesManagerSubtitle: 'Publiez et gérez les relevés de notes PDF pour toute la classe ou pour un étudiant précis',
    uploadGradePdf: 'Publier notes PDF',
    editGradePdf: 'Modifier le relevé',
    gradeTitleLabel: 'Titre de l’examen ou devoir',
    gradeCategoryLabel: 'Type d’évaluation',
    gradeCategoryExam: 'Examen',
    gradeCategoryQuiz: 'Devoir surveillé',
    gradeCategoryHomework: 'Devoir maison',
    gradeCategoryProject: 'Projet',
    gradeTargetLabel: 'Destinataire',
    gradeTargetAll: 'Tous les étudiants (Classe)',
    gradeScoreLabel: 'Note / Résumé (optionnel)',
    gradeNotesLabel: 'Remarques de l’enseignant',
    noGradesTitle: 'Aucune note publiée',
    noGradesDesc: 'Les relevés de notes PDF apparaîtront ici dès leur publication.',
    gradeAllFilter: 'Tous',
    gradeSharedLabel: 'Classe',
    gradePersonalLabel: 'Personnel',
  },
};
