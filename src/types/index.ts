export type UserRole = 'student' | 'teacher' | 'admin';
export type Language = 'ar' | 'en' | 'fr';
export type ThemeMode = 'dark' | 'light';

export type StudentTabId =
  | 'lessons'
  | 'grades'
  | 'announcements'
  | 'practice'
  | 'chat'
  | 'extensions'
  | 'settings';
export type TeacherTabId =
  | 'lessons_manager'
  | 'grades_manager'
  | 'announcements_manager'
  | 'accounts'
  | 'chat'
  | 'practice'
  | 'extensions'
  | 'settings';
export type AppTabId = StudentTabId | TeacherTabId;

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  section: string;
  allowed_sections?: string[];
  avatar_url: string;
  cover_url?: string;
  language: Language;
  theme: ThemeMode;
  is_active: boolean;
  last_seen: string;
  created_at: string;
}

export interface ChatAuthor {
  id: string;
  username?: string;
  display_name: string;
  role: UserRole;
  avatar_url: string;
  cover_url?: string;
  section?: string;
}

export interface Folder {
  id: string;
  title: string;
  description: string;
  cover_url: string;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Lesson {
  id: string;
  folder_id: string;
  title: string;
  description: string;
  pdf_url: string;
  file_name: string;
  file_size: number;
  sort_order: number;
  view_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  name: string;
  description: string;
  image_url: string;
  download_url: string;
  category: string;
  version: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type ChatReactionsMap = Record<string, string[]>;

export interface ChatMessage {
  id: string;
  user_id: string;
  content: string;
  image_url: string;
  audio_url?: string;
  audio_duration?: number;
  reply_to_id: string | null;
  reactions?: ChatReactionsMap;
  is_pinned?: boolean;
  edited_at?: string | null;
  created_at: string;
  profile?: Profile;
  reply_to?: ChatMessage | null;
}

export interface SiteSettings {
  id: number;
  platform_name: string;
  welcome_message: string;
  allow_student_chat_images: boolean;
  default_language: Language;
  updated_at: string;
}

export type GradeCategory = 'exam' | 'quiz' | 'homework' | 'project';

export interface GradeRecord {
  id: string;
  title: string;
  category: GradeCategory;
  score_label: string;
  notes: string;
  student_id: string | null;
  pdf_url: string;
  file_name: string;
  file_size: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type NotificationEventType =
  | 'message'
  | 'lesson'
  | 'announcement'
  | 'grade'
  | 'registration'
  | 'comment'
  | 'contact'
  | 'support'
  | 'system';

export type NotificationSoundPreset = 'pulse' | 'chime' | 'chord' | 'alert';

export interface NotificationPreferences {
  enabled: boolean;
  soundEnabled: boolean;
  volume: number;
  eventToggles: Record<NotificationEventType, boolean>;
  soundMap: Record<NotificationEventType, NotificationSoundPreset>;
}

export interface NotificationItem {
  id: string;
  type: NotificationEventType;
  title: string;
  body: string;
  target_id: string | null;
  target_tab?: string;
  target_user_id?: string | null;
  recipient_role?: 'all' | 'teacher' | 'student';
  actor_id?: string | null;
  actor_name?: string;
  actor_avatar?: string;
  is_read?: boolean;
  created_at: string;
}

export interface PushConfigStatus {
  configured: boolean;
  publicKey: string;
  hasServiceRole: boolean;
}

export interface CodeSnippet {
  id: string;
  name: string;
  html: string;
  css: string;
  js: string;
  updatedAt: string;
}

export interface LastReadLesson {
  lessonId: string;
  folderId: string;
  title: string;
  folderTitle: string;
  openedAt: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface StudyNotePoint {
  text: string;
  highlight?: string;
}

export interface StudyNoteCodeBlock {
  language: string;
  caption?: string;
  code: string;
}

export interface StudyNoteCallout {
  label: string;
  text: string;
}

export interface StudyNoteDiagramFlow {
  title: string;
  steps: string[];
}

export interface StudyNoteSection {
  number: string;
  heading: string;
  summary?: string;
  points: StudyNotePoint[];
  codeBlock?: StudyNoteCodeBlock;
  callout?: StudyNoteCallout;
  diagramFlow?: StudyNoteDiagramFlow;
}

export interface VisualStudyNote {
  id: string;
  title: string;
  subjectTag: string;
  dateLabel: string;
  overview: string;
  language: Language;
  sections: StudyNoteSection[];
  keyTakeaways: string[];
  createdAt: string;
}
