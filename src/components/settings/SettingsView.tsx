import React, {useEffect, useRef, useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {
  Save,
  KeyRound,
  Loader2,
  X,
  Check,
  Eye,
  EyeOff,
  Lock,
  AtSign,
  ShieldCheck,
  Award,
} from 'lucide-react';
import type {
  AppTabId,
  Language,
  NotificationPreferences,
  Profile,
  PushConfigStatus,
  SiteSettings,
  ThemeMode,
} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import type {BrowserPushState} from '../../lib/pushClient';
import {supabase, uploadToStorageWithProgress} from '../../lib/supabase';
import {getRoleLabel, isManagerRole} from '../../lib/roles';
import {sanitizeText} from '../../lib/sanitize';
import {PWAInstallButton} from '../ui/PWAInstallButton';
import {LanguageCycleButton} from '../ui/LanguageCycleButton';
import {NotificationSettingsSection} from '../notifications/NotificationSettingsSection';
import {
  AvatarCameraStudioIcon,
  CoverUploadStudioIcon,
  DevicePhotoStudioIcon,
  PlatformConsoleStudioIcon,
  ProfileIdentityStudioIcon,
  SecurityShieldStudioIcon,
  SignOutStudioIcon,
} from '../ui/SettingsIcons';

interface SettingsViewProps {
  profile: Profile;
  siteSettings: SiteSettings;
  notifPrefs: NotificationPreferences;
  onChangeNotifPrefs: (next: NotificationPreferences) => void;
  pushConfig: PushConfigStatus;
  browserPush: BrowserPushState;
  onRefreshPushState: () => Promise<void>;
  scrollToNotifSettings?: boolean;
  onResetScrollToNotifSettings?: () => void;
  onProfileUpdated: (updated: Profile) => void;
  onSiteSettingsUpdated: (updated: SiteSettings) => void;
  onLanguageChange: (lang: Language) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onLogout: () => Promise<void>;
  onOpenTab?: (tab: AppTabId) => void;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const FLOATING_SNIPPETS = [
  {text: '<div>', start: '7%', top: '22%', delay: '0s'},
  {text: 'const', start: '24%', top: '62%', delay: '1.1s'},
  {text: '{ }', start: '48%', top: '20%', delay: '2.2s'},
  {text: '=>', start: '68%', top: '64%', delay: '0.7s'},
  {text: '</>', start: '84%', top: '28%', delay: '1.7s'},
  {text: 'async', start: '37%', top: '76%', delay: '2.8s'},
];

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
}

const SpotlightCard: React.FC<SpotlightCardProps> = ({children, className = ''}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`highfield-card rounded-3xl ${className}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 highfield-spotlight transition-opacity duration-300 ${
          hovered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  siteSettings,
  notifPrefs,
  onChangeNotifPrefs,
  pushConfig,
  browserPush,
  onRefreshPushState,
  scrollToNotifSettings,
  onResetScrollToNotifSettings,
  onProfileUpdated,
  onSiteSettingsUpdated,
  onLanguageChange,
  onThemeChange,
  onLogout,
  onOpenTab,
  t,
  onNotify,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Parallax state for cover banner (GPU transform only)
  const coverLayerRef = useRef<HTMLDivElement | null>(null);
  const parallaxOffsetRef = useRef({scrollY: 0, mouseX: 0, mouseY: 0});

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Teacher site-wide settings
  const [platformName, setPlatformName] = useState(siteSettings.platform_name);
  const [welcomeMessage, setWelcomeMessage] = useState(siteSettings.welcome_message);
  const [allowChatImages, setAllowChatImages] = useState(siteSettings.allow_student_chat_images);
  const [savingSite, setSavingSite] = useState(false);

  useEffect(() => {
    setDisplayName(profile.display_name);
  }, [profile.display_name]);

  useEffect(() => {
    setPlatformName(siteSettings.platform_name);
    setWelcomeMessage(siteSettings.welcome_message);
    setAllowChatImages(siteSettings.allow_student_chat_images);
  }, [siteSettings]);

  useEffect(() => {
    if (!scrollToNotifSettings) return;
    const timer = setTimeout(() => {
      document.getElementById('notification-settings-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
      onResetScrollToNotifSettings?.();
    }, 140);
    return () => clearTimeout(timer);
  }, [scrollToNotifSettings, onResetScrollToNotifSettings]);

  const applyParallaxTransform = () => {
    const layer = coverLayerRef.current;
    if (!layer) return;
    const {scrollY, mouseX, mouseY} = parallaxOffsetRef.current;
    layer.style.transform = `translate3d(${mouseX}px, ${scrollY + mouseY}px, 0) scale(1.08)`;
  };

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const handleScroll = () => {
      const clamped = Math.min(28, Math.max(-12, window.scrollY * 0.09));
      parallaxOffsetRef.current.scrollY = clamped;
      applyParallaxTransform();
    };

    window.addEventListener('scroll', handleScroll, {passive: true});
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCoverPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    parallaxOffsetRef.current.mouseX = nx * -14;
    parallaxOffsetRef.current.mouseY = ny * -10;
    applyParallaxTransform();
  };

  const handleCoverPointerLeave = () => {
    parallaxOffsetRef.current.mouseX = 0;
    parallaxOffsetRef.current.mouseY = 0;
    applyParallaxTransform();
  };

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopCameraStream();
  }, []);

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: 'user', width: {ideal: 640}, height: {ideal: 640}},
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to access camera.',
      );
    }
  };

  const closeCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
  };

  const uploadAvatarFile = async (file: File) => {
    const localObjectUrl = URL.createObjectURL(file);
    setAvatarPreview(localObjectUrl);
    setUploadingAvatar(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const renamedFile = new File([file], `avatar_${Date.now()}.${ext}`, {
        type: file.type || 'image/jpeg',
      });
      const avatarUrl = await uploadToStorageWithProgress({
        bucket: 'avatars',
        folderPrefix: profile.id,
        file: renamedFile,
        fallbackExt: 'jpg',
      });

      const {data, error} = await supabase
        .from('profiles')
        .update({avatar_url: avatarUrl})
        .eq('id', profile.id)
        .select('*')
        .single();

      if (error) throw error;
      if (data) onProfileUpdated(data as Profile);
      setAvatarPreview(null);
      onNotify('success', t.avatarUpdated);
    } catch (err) {
      setAvatarPreview(null);
      onNotify('error', err instanceof Error ? err.message : 'Avatar upload failed');
    } finally {
      setUploadingAvatar(false);
      URL.revokeObjectURL(localObjectUrl);
    }
  };

  const uploadCoverFile = async (file: File) => {
    const localObjectUrl = URL.createObjectURL(file);
    setCoverPreview(localObjectUrl);
    setUploadingCover(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const renamedFile = new File([file], `cover_${Date.now()}.${ext}`, {
        type: file.type || 'image/jpeg',
      });
      const coverUrl = await uploadToStorageWithProgress({
        bucket: 'avatars',
        folderPrefix: profile.id,
        file: renamedFile,
        fallbackExt: 'jpg',
      });

      const {data, error} = await supabase
        .from('profiles')
        .update({cover_url: coverUrl})
        .eq('id', profile.id)
        .select('*')
        .single();

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('cover_url') || msg.includes('column') || msg.includes('schema cache')) {
          onProfileUpdated({...profile, cover_url: coverUrl});
          onNotify('info', t.coverColumnMissingHint);
          return;
        }
        throw error;
      }

      if (data) onProfileUpdated(data as Profile);
      setCoverPreview(null);
      onNotify('success', t.coverUpdated);
    } catch (err) {
      setCoverPreview(null);
      onNotify('error', err instanceof Error ? err.message : 'Cover upload failed');
    } finally {
      setUploadingCover(false);
      URL.revokeObjectURL(localObjectUrl);
    }
  };

  const handleCaptureSnapshot = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    const size = Math.min(video.videoWidth || 480, video.videoHeight || 480);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sx = ((video.videoWidth || size) - size) / 2;
    const sy = ((video.videoHeight || size) - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
    );
    closeCamera();
    if (blob) {
      const file = new File([blob], `camera_avatar_${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      await uploadAvatarFile(file);
    }
  };

  const handleAvatarFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('error', 'Please select an image file.');
      return;
    }
    await uploadAvatarFile(file);
    if (avatarInputRef.current) avatarInputRef.current.value = '';
  };

  const handleCoverFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('error', 'Please select an image file.');
      return;
    }
    await uploadCoverFile(file);
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(displayName, 80);
    if (!cleanName) return;

    setSavingProfile(true);
    try {
      const {data, error} = await supabase
        .from('profiles')
        .update({display_name: cleanName})
        .eq('id', profile.id)
        .select('*')
        .single();

      if (error) throw error;
      if (data) onProfileUpdated(data as Profile);
      onNotify('success', t.saveChanges);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      onNotify('error', t.passwordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      onNotify('error', t.passwordMismatch);
      return;
    }

    setSavingPassword(true);
    try {
      const {error} = await supabase.auth.updateUser({password: newPassword});
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      onNotify('success', t.updatePassword);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSite(true);
    try {
      const {data, error} = await supabase
        .from('site_settings')
        .update({
          platform_name: sanitizeText(platformName, 60) || 'TS Webo',
          welcome_message: sanitizeText(welcomeMessage, 240),
          allow_student_chat_images: allowChatImages,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1)
        .select('*')
        .single();

      if (error) throw error;
      if (data) onSiteSettingsUpdated(data as SiteSettings);
      onNotify('success', t.saveChanges);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update site settings');
    } finally {
      setSavingSite(false);
    }
  };

  const handleLogoutClick = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const activeAvatarSrc = avatarPreview || profile.avatar_url;
  const activeCoverSrc = coverPreview || profile.cover_url;
  const activeLanguageLabel =
    profile.language === 'ar'
      ? 'العربية'
      : profile.language === 'en'
        ? 'English'
        : 'Français';

  return (
    <motion.div
      initial={prefersReducedMotion ? false : {opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
      className="max-w-4xl mx-auto space-y-6 pb-8"
    >
      {/* Hidden file inputs */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarFilePick}
        className="hidden"
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        onChange={handleCoverFilePick}
        className="hidden"
      />

      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#171717] dark:text-white text-balance">
            {t.settingsTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#777777] dark:text-[#A3A3A3]">
            {t.settingsSubtitle}
          </p>
        </div>
        <PWAInstallButton t={t} />
      </div>

      {/* 1. PROFILE HEADER CARD (Cover Banner + Parallax + Floating Code + Avatar) */}
      <SpotlightCard>
        <div
          onMouseMove={handleCoverPointerMove}
          onMouseLeave={handleCoverPointerLeave}
          className="relative h-44 sm:h-52 md:h-60 w-full overflow-hidden bg-[#F7F7F7] dark:bg-[#090909]"
        >
          {/* Parallax Cover Image or Studio Mesh */}
          <div
            ref={coverLayerRef}
            className="absolute inset-0 will-change-transform transition-transform duration-300 ease-out scale-[1.08]"
          >
            {activeCoverSrc ? (
              <img
                src={activeCoverSrc}
                alt={profile.display_name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="absolute -top-16 start-8 h-64 w-64 rounded-full bg-[#E6C200]/18 dark:bg-[#F5D900]/14 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="absolute -bottom-20 end-10 h-72 w-72 rounded-full bg-[#E6C200]/12 dark:bg-[#F5D900]/10 blur-3xl"
                />
                {/* Subtle studio grid */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-[0.4] dark:opacity-[0.22]"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(230, 194, 0, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(230, 194, 0, 0.14) 1px, transparent 1px)',
                    backgroundSize: '36px 36px',
                  }}
                />
              </>
            )}
          </div>

          {/* Floating Code Snippets */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {FLOATING_SNIPPETS.map((snippet) => (
              <span
                key={snippet.text + snippet.start}
                style={{
                  insetInlineStart: snippet.start,
                  top: snippet.top,
                  animationDelay: snippet.delay,
                }}
                className="highfield-code-drift absolute font-mono text-xs sm:text-sm font-semibold text-[#B89B00]/45 dark:text-[#F5D900]/30 select-none"
              >
                {snippet.text}
              </span>
            ))}
          </div>

          {/* Measured contrast scrim */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 ${
              activeCoverSrc
                ? 'bg-gradient-to-t from-black/80 via-black/30 to-black/15'
                : 'bg-gradient-to-t from-black/10 via-transparent to-transparent dark:from-black/75 dark:via-transparent'
            }`}
          />

          {/* Floating Accessible Change Cover Button */}
          <button
            type="button"
            disabled={uploadingCover}
            onClick={() => coverInputRef.current?.click()}
            aria-label={t.changeCover}
            className="group/cover absolute top-3.5 end-3.5 sm:top-4 sm:end-4 z-20 min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold bg-[#FFFFFF]/90 dark:bg-[#171717]/88 backdrop-blur-xl text-[#171717] dark:text-white border border-black/10 dark:border-white/15 shadow-lg hover:border-[#E6C200] dark:hover:border-[#F5D900] active:scale-95 transition-all cursor-pointer disabled:opacity-60"
          >
            {uploadingCover ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#B89B00] dark:text-[#F5D900]" />
            ) : (
              <CoverUploadStudioIcon className="h-4 w-4 text-[#171717] dark:text-white transition-transform duration-200 group-hover/cover:scale-110" />
            )}
            <span className="whitespace-nowrap">
              {uploadingCover ? t.uploadingCover : t.changeCover}
            </span>
          </button>
        </div>

        {/* Overlapping Circular Profile Avatar + Identity Details */}
        <div className="px-5 sm:px-8 pb-7">
          <div className="relative -mt-14 sm:-mt-16 flex flex-col items-center text-center">
            {/* Avatar with Crisp Brand Yellow Ring */}
            <div className="relative group/avatar">
              <div
                aria-hidden="true"
                className="highfield-avatar-ring absolute -inset-1 rounded-full blur-[2px] opacity-80 group-hover/avatar:opacity-100 transition-opacity duration-300"
              />
              <div className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full p-[3px] bg-[#171717] dark:bg-[#090909] shadow-2xl">
                <div className="relative h-full w-full rounded-full overflow-hidden bg-[#F7F7F7] dark:bg-[#171717] flex items-center justify-center">
                  {activeAvatarSrc ? (
                    <img
                      src={activeAvatarSrc}
                      alt={profile.display_name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#B89B00] dark:text-[#F5D900]">
                      {profile.display_name.slice(0, 2).toUpperCase()}
                    </span>
                  )}

                  {/* Interactive Hover/Tap Overlay for Avatar Upload */}
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label={t.changeAvatar}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/70 text-white opacity-0 group-hover/avatar:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="h-6 w-6 animate-spin text-[#F5D900]" />
                    ) : (
                      <>
                        <AvatarCameraStudioIcon className="h-6 w-6 text-white" />
                        <span className="text-[10px] font-bold tracking-wide">
                          {t.changeAvatar}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Floating Quick Camera/Upload Trigger for Mobile Touch */}
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                aria-label={t.uploadPhoto}
                title={t.uploadPhoto}
                className="ds-icon-btn absolute bottom-0.5 end-0.5 h-10 w-10 rounded-full border border-[#E6C200]/60 dark:border-[#F5D900]/55 shadow-lg"
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#B89B00] dark:text-[#F5D900]" />
                ) : (
                  <DevicePhotoStudioIcon className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Name, @username, Role & Section */}
            <h2 className="mt-4 text-xl sm:text-2xl font-extrabold tracking-tight text-[#171717] dark:text-white">
              {profile.display_name}
            </h2>

            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-[#777777] dark:text-[#A3A3A3]">
              <span dir="ltr" className="font-mono text-[#B89B00] dark:text-[#F5D900] font-semibold">
                @{profile.username}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#171717] dark:text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
                {getRoleLabel(profile.role, t)}
              </span>
              {profile.section ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#777777] dark:text-[#A3A3A3]">
                    {profile.section}
                  </span>
                </>
              ) : null}
            </div>

            {/* Clean Avatar Photo Actions (Upload + Camera Capture) */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="liquid-btn liquid-btn-glass min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <DevicePhotoStudioIcon className="h-4 w-4 shrink-0" />
                <span>{t.uploadPhoto}</span>
              </button>
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={openCamera}
                className="liquid-btn liquid-btn-tint min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <AvatarCameraStudioIcon className="h-4 w-4 shrink-0" />
                <span>{t.takePhoto}</span>
              </button>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* 2. PROFILE INFORMATION SECTION */}
      <SpotlightCard className="p-6 sm:p-7">
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/16 border border-[#E6C200]/40 dark:border-[#F5D900]/35 flex items-center justify-center text-[#171717] dark:text-white shrink-0">
              <ProfileIdentityStudioIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
                {t.profileSection}
              </h2>
              <p className="text-xs text-[#777777] dark:text-[#A3A3A3]">
                {t.readonlyAccountHint}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                {t.displayName}
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="ds-input flex-1 min-h-[46px] rounded-xl px-4 text-base sm:text-sm font-medium"
                />
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="liquid-btn liquid-btn-primary min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-6 text-xs font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {savingProfile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{savingProfile ? t.saving : t.saveChanges}</span>
                </button>
              </div>
            </div>

            {/* Read-only RLS-protected identity fields */}
            <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#090909] border border-black/10 dark:border-white/10 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#777777] dark:text-[#A3A3A3]">
                  {t.username}
                </p>
                <p dir="ltr" className="mt-0.5 font-mono text-sm font-bold text-[#171717] dark:text-white truncate">
                  @{profile.username}
                </p>
              </div>
              <AtSign className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#090909] border border-black/10 dark:border-white/10 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#777777] dark:text-[#A3A3A3]">
                  {t.accountRole}
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#171717] dark:text-white truncate">
                  {getRoleLabel(profile.role, t)}
                  {profile.section ? ` · ${profile.section}` : ''}
                </p>
              </div>
              <Lock className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            </div>
          </div>
        </form>
      </SpotlightCard>

      {/* 3. PREFERENCES: SINGLE-BUTTON LANGUAGE CYCLER & APPEARANCE SWITCHER */}
      <SpotlightCard className="p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
              {t.preferencesSection}
            </h2>
            <p className="text-xs text-[#777777] dark:text-[#A3A3A3]">
              {t.languageLabel}:{' '}
              <span className="font-bold text-[#B89B00] dark:text-[#F5D900]">
                {activeLanguageLabel}
              </span>{' '}
              · {t.themeLabel}:{' '}
              <span className="font-bold text-[#171717] dark:text-white">
                {profile.theme === 'dark' ? t.darkMode : t.lightMode}
              </span>
            </p>
            <p className="text-[11px] text-[#777777] dark:text-[#A3A3A3]">
              {t.languageCycleHint}
            </p>
          </div>

          {/* Companion Tactile Squircle Switches (Single Language Cycler + Dark/Light Toggle) */}
          <div className="flex items-center gap-3.5 self-start sm:self-center">
            <LanguageCycleButton
              language={profile.language}
              onChangeLanguage={onLanguageChange}
              variant="tactile"
            />

            <button
              type="button"
              onClick={() => onThemeChange(profile.theme === 'dark' ? 'light' : 'dark')}
              aria-label={profile.theme === 'dark' ? t.lightMode : t.darkMode}
              aria-pressed={profile.theme === 'dark'}
              className="highfield-tactile-btn group"
            >
              <span className="relative flex h-8 w-8 items-center justify-center">
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-full blur-md transition-all duration-500 ${
                    profile.theme === 'dark'
                      ? 'bg-[#F5D900]/30 scale-110 group-hover:scale-125'
                      : 'bg-[#E6C200]/35 scale-100 group-hover:scale-125'
                  }`}
                />
                <svg
                  viewBox="0 0 24 24"
                  className={`relative h-7 w-7 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    profile.theme === 'dark'
                      ? 'rotate-0 text-[#F5D900] group-hover:-rotate-12'
                      : 'rotate-90 text-[#B89B00] group-hover:rotate-[135deg]'
                  }`}
                  fill="none"
                  aria-hidden="true"
                >
                  {profile.theme === 'dark' ? (
                    <>
                      <path
                        d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a7.5 7.5 0 1 0 11 11Z"
                        fill="currentColor"
                        className="transition-all duration-500"
                      />
                      <circle
                        cx="17.5"
                        cy="6.5"
                        r="1.15"
                        fill="#FFFFFF"
                        className="transition-transform duration-500 group-hover:scale-125"
                      />
                      <circle
                        cx="20.5"
                        cy="9.5"
                        r="0.8"
                        fill="#F5D900"
                        className="transition-transform duration-700 group-hover:scale-125"
                      />
                    </>
                  ) : (
                    <>
                      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
                      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <line x1="12" y1="2.2" x2="12" y2="4.2" />
                        <line x1="12" y1="19.8" x2="12" y2="21.8" />
                        <line x1="2.2" y1="12" x2="4.2" y2="12" />
                        <line x1="19.8" y1="12" x2="21.8" y2="12" />
                        <line x1="5.07" y1="5.07" x2="6.49" y2="6.49" />
                        <line x1="17.51" y1="17.51" x2="18.93" y2="18.93" />
                        <line x1="5.07" y1="18.93" x2="6.49" y2="17.51" />
                        <line x1="17.51" y1="6.49" x2="18.93" y2="5.07" />
                      </g>
                    </>
                  )}
                </svg>
              </span>
            </button>
          </div>
        </div>
      </SpotlightCard>

      {/* 4. TEACHER / ADMIN PLATFORM SETTINGS */}
      {isManagerRole(profile.role) && (
        <SpotlightCard className="p-6 sm:p-7">
          <form onSubmit={handleSaveSiteSettings} className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/16 border border-[#E6C200]/40 dark:border-[#F5D900]/35 flex items-center justify-center text-[#171717] dark:text-white shrink-0">
                <PlatformConsoleStudioIcon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
                {t.siteSettingsSection}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                  {t.platformNameLabel}
                </label>
                <input
                  type="text"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="ds-input w-full min-h-[46px] rounded-xl px-4 text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                  {t.welcomeMessageLabel}
                </label>
                <input
                  type="text"
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  className="ds-input w-full min-h-[46px] rounded-xl px-4 text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                role="switch"
                aria-checked={allowChatImages}
                aria-label={t.allowChatImagesLabel}
                onClick={() => setAllowChatImages((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  allowChatImages
                    ? 'bg-[#E6C200] dark:bg-[#F5D900]'
                    : 'bg-black/20 dark:bg-white/20'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white dark:bg-[#090909] shadow-xs transition-transform ${
                    allowChatImages ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span
                onClick={() => setAllowChatImages((v) => !v)}
                className="text-sm text-[#171717] dark:text-[#E5E5E5] cursor-pointer"
              >
                {t.allowChatImagesLabel}
              </span>
            </div>

            <button
              type="submit"
              disabled={savingSite}
              className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {savingSite ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>{t.saveChanges}</span>
            </button>
          </form>

          {onOpenTab && (
            <div className="mt-5 pt-4 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-[#777777] dark:text-[#A3A3A3]">
                {t.teacherQuickTools}
              </span>
              <button
                type="button"
                onClick={() => onOpenTab('grades_manager')}
                className="liquid-btn liquid-btn-tint min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Award className="h-4 w-4" />
                <span>{t.tabGradesManager}</span>
              </button>
            </div>
          )}
        </SpotlightCard>
      )}

      {/* 4.5 NOTIFICATIONS, AUDIO ENGINE & SUPPORT REQUEST */}
      <NotificationSettingsSection
        profile={profile}
        prefs={notifPrefs}
        onChangePrefs={onChangeNotifPrefs}
        pushConfig={pushConfig}
        browserPush={browserPush}
        onRefreshPushState={onRefreshPushState}
        t={t}
        onNotify={onNotify}
      />

      {/* 5. SECURITY & SESSION (Dedicated Bottom Section: Change Password + Sign Out) */}
      <SpotlightCard className="p-6 sm:p-7">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/16 border border-[#E6C200]/40 dark:border-[#F5D900]/35 flex items-center justify-center text-[#171717] dark:text-white shrink-0">
              <SecurityShieldStudioIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#171717] dark:text-white">
                {t.securitySessionTitle}
              </h2>
              <p className="text-xs text-[#777777] dark:text-[#A3A3A3]">
                {t.securitySessionSubtitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                  {t.newPassword}
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="ds-input w-full min-h-[46px] rounded-xl ps-4 pe-12 text-base sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-label={showNewPassword ? t.hidePassword : t.showPassword}
                    className="absolute top-1/2 -translate-y-1/2 end-1.5 min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#777777] hover:text-[#B89B00] dark:text-[#A3A3A3] dark:hover:text-[#F5D900] transition-colors cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                  {t.confirmPassword}
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="ds-input w-full min-h-[46px] rounded-xl ps-4 pe-12 text-base sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? t.hidePassword : t.showPassword}
                    className="absolute top-1/2 -translate-y-1/2 end-1.5 min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#777777] hover:text-[#B89B00] dark:text-[#A3A3A3] dark:hover:text-[#F5D900] transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="liquid-btn liquid-btn-tint min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              <span>{t.updatePassword}</span>
            </button>
          </form>

          {/* Hairline Divider + Sign Out Action Row */}
          <div className="pt-5 border-t border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#171717] dark:text-white">
                {t.logout}
              </h3>
              <p className="text-xs text-[#777777] dark:text-[#A3A3A3] mt-0.5">
                {t.signOutSubtitle}
              </p>
            </div>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogoutClick}
              className="ios-liquid-glass-red-btn group/logout min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-2.5 text-xs font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap !text-[#DC2626] dark:!text-[#FF6B6B]"
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SignOutStudioIcon className="h-4 w-4 transition-transform duration-200 group-hover/logout:translate-x-0.5 rtl:group-hover/logout:-translate-x-0.5 drop-shadow-[0_0_8px_rgba(239,68,68,0.45)]" />
              )}
              <span>{t.logout}</span>
            </button>
          </div>
        </div>
      </SpotlightCard>

      {/* Camera Snapshot Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 backdrop-blur-sm p-4">
          <div className="ds-popover w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#171717] dark:text-white">{t.takePhoto}</h3>
              <button
                type="button"
                onClick={closeCamera}
                aria-label={t.close}
                className="ds-icon-btn min-h-[40px] min-w-[40px] rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-square rounded-2xl overflow-hidden bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={closeCamera}
                className="liquid-btn liquid-btn-glass flex-1 min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                className="liquid-btn liquid-btn-primary flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-extrabold cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>{t.capturePhoto}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
