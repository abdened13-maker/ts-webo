import React, {useEffect} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {Settings, X} from 'lucide-react';
import type {AppTabId, Profile} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {PWAInstallButton} from '../ui/PWAInstallButton';
import type {BrandAlertState} from '../ui/EmeraldGemLogo';

export interface NavTabItem {
  id: AppTabId;
  label: string;
  icon: React.FC<{className?: string}>;
  badge?: number;
}

interface SidebarContentProps {
  profile: Profile;
  platformName: string;
  navItems: NavTabItem[];
  activeTab: AppTabId;
  brandAlert: BrandAlertState | null;
  layoutIdPrefix: string;
  t: TranslationDict;
  onSelectTab: (tab: AppTabId) => void;
  onBrandClick: () => void;
  onCloseDrawer?: () => void;
}

const SidebarContent: React.FC<SidebarContentProps> = ({
  profile,
  platformName,
  navItems,
  activeTab,
  brandAlert,
  layoutIdPrefix,
  t,
  onSelectTab,
  onBrandClick,
  onCloseDrawer,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="ios-liquid-glass-sidebar relative h-full w-full flex flex-col rounded-3xl overflow-hidden text-white">
      {/* Subtle top specular highlight rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent z-10"
      />

      {/* Brand Header */}
      <div className="relative px-3 pt-3 pb-2 border-b border-white/[0.09] shrink-0">
        {onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label={t.close}
            className="absolute top-3 end-3 z-20 h-9 w-9 rounded-xl bg-black/65 border border-white/15 text-white/85 hover:text-[#F5D900] hover:border-[#F5D900]/45 flex items-center justify-center transition-transform duration-150 active:scale-95 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <motion.button
          type="button"
          key={brandAlert ? `${layoutIdPrefix}-brand-${brandAlert.key}` : `${layoutIdPrefix}-brand-idle`}
          onClick={onBrandClick}
          animate={brandAlert && !prefersReducedMotion ? {scale: [1, 1.025, 1]} : undefined}
          whileHover={prefersReducedMotion ? undefined : {scale: 1.015}}
          whileTap={prefersReducedMotion ? undefined : {scale: 0.975}}
          transition={{type: 'spring', stiffness: 420, damping: 28}}
          aria-label={platformName || 'Web D Ghazaouet'}
          className="w-full rounded-2xl overflow-hidden bg-black/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D900]/70 block"
        >
          <img
            src="/assets/aistudio/60af2ad1-bd0d-4653-bcaa-a8c2a203ecac_removalai_preview_b5e02c97.png"
            alt={platformName || 'Web D Ghazaouet'}
            decoding="async"
            loading="eager"
            className={`w-full h-auto object-contain mx-auto block -mb-[34%] select-none ${
              !prefersReducedMotion ? 'sidebar-banner-breathe' : ''
            }`}
          />
        </motion.button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 min-h-0 p-2.5 space-y-1 overflow-y-auto no-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`group relative w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-[13px] font-bold transition-transform duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                active
                  ? 'text-white'
                  : 'text-[#A4A4B0] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {active && (
                <motion.div
                  layoutId={`${layoutIdPrefix}ActiveTab`}
                  transition={{type: 'spring', stiffness: 420, damping: 32}}
                  className="absolute inset-0 rounded-2xl bg-[#F5D900]/14 border border-[#F5D900]/38 shadow-[0_8px_20px_-10px_rgba(245,217,0,0.28),inset_0_1px_0_rgba(255,255,255,0.16)]"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-8 w-8 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                    active
                      ? 'bg-[#F5D900] text-[#090909] shadow-sm'
                      : 'bg-white/[0.07] text-[#A3A3A3] group-hover:text-[#F5D900]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && item.badge > 0 ? (
                <span className="relative z-10 min-w-[22px] h-5 px-1.5 rounded-full bg-[#F5D900] text-[#090909] font-mono text-[11px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Footer: PWA Install + Account Settings */}
      <div className="p-3 border-t border-white/[0.09] space-y-2 shrink-0 bg-black/25">
        <PWAInstallButton t={t} />
        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          aria-label={t.tabSettings}
          className={`relative w-full flex items-center justify-between gap-2.5 rounded-2xl p-2 transition-transform duration-150 active:scale-[0.98] text-start cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-[#F5D900]/14 border border-[#F5D900]/38 shadow-[0_8px_20px_-10px_rgba(245,217,0,0.28)]'
              : 'hover:bg-white/[0.06] border border-transparent'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover border border-[#F5D900] shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-[#F5D900]/20 text-[#F5D900] border border-[#F5D900]/45 flex items-center justify-center text-xs font-extrabold shrink-0">
                {(profile.display_name || profile.username || 'TS').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {profile.display_name}
              </p>
              <p className="text-[11px] font-mono text-[#A3A3A3] truncate">
                @{profile.username}
              </p>
            </div>
          </div>
          <Settings
            className={`h-4 w-4 shrink-0 transition-colors ${
              activeTab === 'settings' ? 'text-[#F5D900]' : 'text-[#A3A3A3]'
            }`}
          />
        </button>
      </div>
    </div>
  );
};

interface DesktopSidebarProps {
  profile: Profile;
  platformName: string;
  navItems: NavTabItem[];
  activeTab: AppTabId;
  brandAlert: BrandAlertState | null;
  t: TranslationDict;
  onSelectTab: (tab: AppTabId) => void;
  onBrandClick: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = (props) => {
  return (
    <aside className="hidden lg:block w-[260px] shrink-0">
      <div className="sticky top-0 h-dvh p-3 pr-2 rtl:pr-3 rtl:pl-2">
        <SidebarContent {...props} layoutIdPrefix="desktopSidebar" />
      </div>
    </aside>
  );
};

interface MobileSidebarDrawerProps extends DesktopSidebarProps {
  open: boolean;
  isRtl: boolean;
  onClose: () => void;
}

export const MobileSidebarDrawer: React.FC<MobileSidebarDrawerProps> = ({
  open,
  isRtl,
  onClose,
  onSelectTab,
  onBrandClick,
  ...rest
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  const slideOffset = isRtl ? 32 : -32;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden flex">
          {/* Backdrop */}
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-black/68 backdrop-blur-sm"
          />

          {/* Slide-over Liquid Glass Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={rest.platformName || 'TS Webo'}
            initial={prefersReducedMotion ? {opacity: 0} : {opacity: 0, x: slideOffset}}
            animate={prefersReducedMotion ? {opacity: 1} : {opacity: 1, x: 0}}
            exit={prefersReducedMotion ? {opacity: 0} : {opacity: 0, x: slideOffset}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="relative z-10 h-dvh w-[min(288px,calc(100vw-2.5rem))] p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] will-change-transform"
          >
            <SidebarContent
              {...rest}
              layoutIdPrefix="mobileDrawer"
              onCloseDrawer={onClose}
              onSelectTab={(tab) => {
                onSelectTab(tab);
                onClose();
              }}
              onBrandClick={() => {
                onBrandClick();
                onClose();
              }}
            />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
