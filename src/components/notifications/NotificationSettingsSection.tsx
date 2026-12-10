import React, {useState} from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Loader2,
  Mail,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
  Play,
  Radio,
} from 'lucide-react';
import type {
  NotificationEventType,
  NotificationPreferences,
  NotificationSoundPreset,
  Profile,
  PushConfigStatus,
} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {
  subscribeBrowserPush,
  unsubscribeBrowserPush,
  sendTestPushNotification,
  dispatchServerPush,
  type BrowserPushState,
} from '../../lib/pushClient';
import {testNotificationSound} from '../../lib/notificationSounds';
import {getNotificationEventMeta} from '../../lib/notificationMeta';
import {isSupabaseConfigured, supabase} from '../../lib/supabase';
import {isManagerRole} from '../../lib/roles';
import {sanitizeText} from '../../lib/sanitize';

interface NotificationSettingsSectionProps {
  profile: Profile;
  prefs: NotificationPreferences;
  onChangePrefs: (next: NotificationPreferences) => void;
  pushConfig: PushConfigStatus;
  browserPush: BrowserPushState;
  onRefreshPushState: () => Promise<void>;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const CONFIGURABLE_EVENTS: NotificationEventType[] = [
  'message',
  'lesson',
  'announcement',
  'grade',
  'registration',
  'contact',
  'support',
];

export const NotificationSettingsSection: React.FC<NotificationSettingsSectionProps> = ({
  profile,
  prefs,
  onChangePrefs,
  pushConfig,
  browserPush,
  onRefreshPushState,
  t,
  onNotify,
}) => {
  const [enablingPush, setEnablingPush] = useState(false);
  const [testingPush, setTestingPush] = useState(false);

  // Student Contact / Support Request form state
  const [supportCategory, setSupportCategory] = useState<'support' | 'contact'>('support');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportBody, setSupportBody] = useState('');
  const [sendingSupport, setSendingSupport] = useState(false);

  const visibleEvents =
    isManagerRole(profile.role)
      ? CONFIGURABLE_EVENTS
      : CONFIGURABLE_EVENTS.filter((e) => e !== 'registration' && e !== 'contact' && e !== 'support');

  const presetOptions: Array<{value: NotificationSoundPreset; label: string}> = [
    {value: 'pulse', label: t.presetPulse},
    {value: 'chime', label: t.presetChime},
    {value: 'chord', label: t.presetChord},
    {value: 'alert', label: t.presetAlert},
  ];

  const handleEnablePush = async () => {
    setEnablingPush(true);
    try {
      const result = await subscribeBrowserPush(pushConfig.publicKey);
      await onRefreshPushState();
      if (result.ok) {
        onNotify('success', t.pushStatusGranted);
      } else {
        onNotify('error', result.error || t.pushStatusDenied);
      }
    } finally {
      setEnablingPush(false);
    }
  };

  const handleDisablePush = async () => {
    setEnablingPush(true);
    try {
      await unsubscribeBrowserPush();
      await onRefreshPushState();
      onNotify('info', t.disablePushBtn);
    } finally {
      setEnablingPush(false);
    }
  };

  const handleTestPush = async () => {
    setTestingPush(true);
    try {
      testNotificationSound('pulse', prefs.volume);
      const res = await sendTestPushNotification(
        'Web D Ghazwet',
        t.testPushSentServer,
      );
      if (res.mode === 'server') {
        onNotify('success', t.testPushSentServer);
      } else if (res.mode === 'local') {
        onNotify('success', t.testPushSentLocal);
      } else {
        onNotify('error', res.error || t.pushStatusDefault);
      }
    } finally {
      setTestingPush(false);
    }
  };

  const handleToggleEvent = (evType: NotificationEventType) => {
    onChangePrefs({
      ...prefs,
      eventToggles: {
        ...prefs.eventToggles,
        [evType]: !prefs.eventToggles[evType],
      },
    });
  };

  const handleChangeEventPreset = (
    evType: NotificationEventType,
    preset: NotificationSoundPreset,
  ) => {
    onChangePrefs({
      ...prefs,
      soundMap: {
        ...prefs.soundMap,
        [evType]: preset,
      },
    });
    testNotificationSound(preset, prefs.volume);
  };

  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = sanitizeText(supportSubject, 120);
    const body = sanitizeText(supportBody, 800);
    if (!subject || !body || !isSupabaseConfigured) return;

    setSendingSupport(true);
    try {
      const {data: notifId, error} = await supabase.rpc('send_support_request', {
        req_subject: subject,
        req_body: body,
        req_category: supportCategory,
      });
      if (error) throw error;

      setSupportSubject('');
      setSupportBody('');
      onNotify('success', t.supportSentSuccess);

      dispatchServerPush({
        notificationId: typeof notifId === 'string' ? notifId : undefined,
        type: supportCategory,
      });
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to send request');
    } finally {
      setSendingSupport(false);
    }
  };

  const permissionLabel =
    browserPush.permission === 'granted'
      ? t.pushStatusGranted
      : browserPush.permission === 'denied'
        ? t.pushStatusDenied
        : browserPush.permission === 'unsupported'
          ? t.pushStatusUnsupported
          : t.pushStatusDefault;

  return (
    <div id="notification-settings-section" className="space-y-6 scroll-mt-24">
      {/* Main Notification & Sound Dashboard Card */}
      <div className="highfield-card rounded-3xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/16 border border-[#E6C200]/40 dark:border-[#F5D900]/35 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900] shrink-0">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#171717] dark:text-white">
                {t.notifSettingsTitle}
              </h2>
              <p className="text-xs text-[#777777] dark:text-[#A3A3A3]">
                {t.notifSettingsSubtitle}
              </p>
            </div>
          </div>

          {/* Master & Sound Quick Switches */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={prefs.enabled}
              onClick={() => onChangePrefs({...prefs, enabled: !prefs.enabled})}
              className={`min-h-[40px] inline-flex items-center gap-2.5 rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                prefs.enabled
                  ? 'bg-[#E6C200]/16 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] border-[#E6C200]/55 dark:border-[#F5D900]/45'
                  : 'bg-[#FFFFFF] dark:bg-[#090909] text-[#777777] dark:text-[#A3A3A3] border-black/10 dark:border-white/10'
              }`}
            >
              {prefs.enabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
              <span>{t.masterNotifLabel}</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  prefs.enabled ? 'bg-[#E6C200] dark:bg-[#F5D900]' : 'bg-black/20 dark:bg-white/20'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white dark:bg-[#090909] shadow-xs transition-transform ${
                    prefs.enabled ? 'translate-x-4 rtl:-translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.soundEnabled}
              onClick={() => onChangePrefs({...prefs, soundEnabled: !prefs.soundEnabled})}
              className={`min-h-[40px] inline-flex items-center gap-2.5 rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                prefs.soundEnabled
                  ? 'bg-[#E6C200]/16 dark:bg-[#F5D900]/16 text-[#171717] dark:text-[#F5D900] border-[#E6C200]/55 dark:border-[#F5D900]/45'
                  : 'bg-[#FFFFFF] dark:bg-[#090909] text-[#777777] dark:text-[#A3A3A3] border-black/10 dark:border-white/10'
              }`}
            >
              {prefs.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>{t.soundAlertsLabel}</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  prefs.soundEnabled ? 'bg-[#E6C200] dark:bg-[#F5D900]' : 'bg-black/20 dark:bg-white/20'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white dark:bg-[#090909] shadow-xs transition-transform ${
                    prefs.soundEnabled ? 'translate-x-4 rtl:-translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Browser Web Push Status & Controls */}
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#090909] border border-black/10 dark:border-white/10 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Radio className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900]" />
                <span className="text-xs font-extrabold text-[#171717] dark:text-white">
                  {t.browserPushTitle}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold border ${
                    browserPush.permission === 'granted'
                      ? 'bg-green-500/12 text-green-700 dark:text-green-400 border-green-500/30'
                      : browserPush.permission === 'denied'
                        ? 'bg-red-500/12 text-red-700 dark:text-red-400 border-red-500/30'
                        : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  }`}
                >
                  {browserPush.permission === 'granted' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <ShieldAlert className="h-3 w-3" />
                  )}
                  <span>{permissionLabel}</span>
                </span>
              </div>
              <p className="text-[11px] text-[#777777] dark:text-[#A3A3A3]">
                {pushConfig.configured && pushConfig.hasServiceRole
                  ? t.pushServerReady
                  : t.pushServerNotConfigured}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!browserPush.subscribed || browserPush.permission !== 'granted' ? (
                <button
                  type="button"
                  disabled={enablingPush || browserPush.permission === 'unsupported'}
                  onClick={handleEnablePush}
                  className="liquid-btn liquid-btn-primary min-h-[40px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {enablingPush ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                  <span>{t.enablePushBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={enablingPush}
                  onClick={handleDisablePush}
                  className="liquid-btn liquid-btn-danger min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <BellOff className="h-3.5 w-3.5" />
                  <span>{t.disablePushBtn}</span>
                </button>
              )}

              <button
                type="button"
                disabled={testingPush || browserPush.permission !== 'granted'}
                onClick={handleTestPush}
                className="liquid-btn liquid-btn-tint min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {testingPush ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5 rtl:rotate-180" />
                )}
                <span>{t.testPushBtn}</span>
              </button>
            </div>
          </div>

          {(!pushConfig.configured || !pushConfig.hasServiceRole) && (
            <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
              {t.pushServerMissingHint}
            </p>
          )}
        </div>

        {/* Sound Volume Slider */}
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#090909] border border-black/10 dark:border-white/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-4 w-4 text-[#B89B00] dark:text-[#F5D900] shrink-0" />
            <span className="text-xs font-bold text-[#171717] dark:text-[#E5E5E5]">
              {t.soundVolumeLabel}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-1 sm:max-w-xs">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={prefs.volume}
              onChange={(e) => onChangePrefs({...prefs, volume: Number(e.target.value)})}
              className="flex-1 accent-[#E6C200] dark:accent-[#F5D900] cursor-pointer"
            />
            <span className="font-mono text-xs font-bold text-[#171717] dark:text-white w-10 text-end tabular-nums">
              {prefs.volume}%
            </span>
          </div>
        </div>

        {/* Per-Event Toggles & Sound Preset Selector */}
        <div className="space-y-2.5">
          {visibleEvents.map((evType) => {
            const meta = getNotificationEventMeta(evType, t);
            const EventIcon = meta.Icon;
            const isEnabled = prefs.eventToggles[evType] !== false;
            const currentPreset = prefs.soundMap[evType] || 'pulse';

            return (
              <div
                key={evType}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFFFFF] dark:bg-[#090909] border border-black/10 dark:border-white/10 px-3.5 py-2.5 hover:border-[#E6C200]/50 dark:hover:border-[#F5D900]/45 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-[160px]">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    aria-label={meta.label}
                    onClick={() => handleToggleEvent(evType)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                      isEnabled
                        ? 'bg-[#E6C200] dark:bg-[#F5D900]'
                        : 'bg-black/20 dark:bg-white/20'
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white dark:bg-[#090909] shadow-xs transition-transform ${
                        isEnabled ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <span
                    className={`h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                  >
                    <EventIcon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-bold text-[#171717] dark:text-white">
                    {meta.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 ms-auto">
                  <select
                    value={currentPreset}
                    onChange={(e) =>
                      handleChangeEventPreset(
                        evType,
                        e.target.value as NotificationSoundPreset,
                      )
                    }
                    aria-label={t.soundPresetLabel}
                    className="ds-input min-h-[40px] rounded-xl px-2.5 text-base sm:text-xs font-semibold cursor-pointer"
                  >
                    {presetOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => testNotificationSound(currentPreset, prefs.volume)}
                    title={t.testSound}
                    aria-label={t.testSound}
                    className="liquid-btn liquid-btn-tint min-h-[40px] min-w-[40px] px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-[11px] font-bold cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span className="hidden sm:inline">{t.testSound}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Direct Contact / Support Request Card (triggers real-time Teacher notification + sound + push) */}
      <div className="highfield-card rounded-3xl p-6 sm:p-7">
        <form onSubmit={handleSubmitSupport} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#E6C200]/16 dark:bg-[#F5D900]/16 border border-[#E6C200]/40 dark:border-[#F5D900]/35 flex items-center justify-center text-[#B89B00] dark:text-[#F5D900] shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#171717] dark:text-white">
                {t.supportCardTitle}
              </h3>
              <p className="text-xs text-[#777777] dark:text-[#A3A3A3]">
                {t.supportCardSubtitle}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                {t.supportCategoryLabel}
              </label>
              <select
                value={supportCategory}
                onChange={(e) => setSupportCategory(e.target.value as 'support' | 'contact')}
                className="ds-input w-full min-h-[44px] rounded-xl px-3 text-base sm:text-sm font-semibold"
              >
                <option value="support">{t.eventSupport}</option>
                <option value="contact">{t.eventContact}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#171717] dark:text-[#E5E5E5] mb-1.5">
                {t.supportSubjectPlaceholder}
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder={t.supportSubjectPlaceholder}
                className="ds-input w-full min-h-[44px] rounded-xl px-3.5 text-base sm:text-sm"
              />
            </div>
          </div>

          <textarea
            rows={3}
            required
            maxLength={800}
            value={supportBody}
            onChange={(e) => setSupportBody(e.target.value)}
            placeholder={t.supportMessagePlaceholder}
            className="ds-input w-full rounded-xl p-3.5 text-base sm:text-sm"
          />

          <button
            type="submit"
            disabled={sendingSupport || !supportSubject.trim() || !supportBody.trim()}
            className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {sendingSupport ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4 rtl:rotate-180" />
            )}
            <span>{t.sendSupportBtn}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
