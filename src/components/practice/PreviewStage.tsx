import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Maximize2,
  Minimize2,
  Monitor,
  RotateCcw,
  RotateCw,
  Smartphone,
  Tablet,
  Wifi,
} from 'lucide-react';
import type {TranslationDict} from '../../i18n/translations';
import type {
  DeviceOrientation,
  DevicePreset,
  PreviewZoom,
} from './playgroundUtils';

interface PreviewStageProps {
  compiledDoc: string;
  devicePreset: DevicePreset;
  orientation: DeviceOrientation;
  zoom: PreviewZoom;
  isFullscreen: boolean;
  heightClass: string;
  t: TranslationDict;
  onChangeDevice: (device: DevicePreset) => void;
  onToggleOrientation: () => void;
  onChangeZoom: (zoom: PreviewZoom) => void;
  onReload: () => void;
  onToggleFullscreen: () => void;
}

const DEVICE_DIMENSIONS: Record<Exclude<DevicePreset, 'desktop'>, {w: number; h: number}> = {
  phone: {w: 390, h: 740},
  tablet: {w: 768, h: 960},
};

export const PreviewStage: React.FC<PreviewStageProps> = ({
  compiledDoc,
  devicePreset,
  orientation,
  zoom,
  isFullscreen,
  heightClass,
  t,
  onChangeDevice,
  onToggleOrientation,
  onChangeZoom,
  onReload,
  onToggleFullscreen,
}) => {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{w: number; h: number}>({w: 360, h: 420});
  const [reloadSpin, setReloadSpin] = useState(false);

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      setStageSize({
        w: Math.max(200, el.clientWidth),
        h: Math.max(200, el.clientHeight),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const frameDimensions = useMemo(() => {
    if (devicePreset === 'desktop') return null;
    const base = DEVICE_DIMENSIONS[devicePreset];
    const width = orientation === 'portrait' ? base.w : base.h;
    const height = orientation === 'portrait' ? base.h : base.w;
    return {width, height};
  }, [devicePreset, orientation]);

  const scaleFactor = useMemo(() => {
    if (!frameDimensions) return 1;
    if (zoom === '75') return 0.75;
    if (zoom === '100') {
      // Prevent horizontal clipping on ultra-narrow viewports even at 100%
      const maxFitW = Math.max(0.45, (stageSize.w - 24) / (frameDimensions.width + 24));
      return Math.min(1, maxFitW);
    }
    // 'fit' mode: auto-fit both width & height inside the preview stage
    const availW = Math.max(180, stageSize.w - 28);
    const availH = Math.max(180, stageSize.h - 28);
    const bezelPadW = devicePreset === 'phone' ? 24 : 28;
    const bezelPadH = devicePreset === 'phone' ? 54 : 36;
    const fitW = availW / (frameDimensions.width + bezelPadW);
    const fitH = availH / (frameDimensions.height + bezelPadH);
    return Math.min(1, Math.max(0.32, Math.min(fitW, fitH)));
  }, [devicePreset, frameDimensions, stageSize.h, stageSize.w, zoom]);

  const handleTriggerReload = () => {
    setReloadSpin(true);
    onReload();
    setTimeout(() => setReloadSpin(false), 380);
  };

  return (
    <section
      className={`studio-liquid-glass relative rounded-[24px] overflow-hidden flex flex-col min-w-0 max-w-full ${heightClass}`}
    >
      {/* Top Specular Highlight Rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-black/15 dark:via-white/35 to-transparent z-10"
      />

      {/* Android Studio-Style Device & Preview Toolbar */}
      <div className="studio-liquid-subbar px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Start: Live Badge + Device Switcher (Phone / Tablet / Desktop) */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/30 text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
            <span>{t.livePreviewStage}</span>
          </div>

          <div
            role="group"
            aria-label={t.livePreviewStage}
            className="inline-flex items-center gap-0.5 rounded-xl bg-black/[0.06] dark:bg-black/50 border border-black/[0.08] dark:border-white/[0.1] p-0.5"
          >
            {(
              [
                {id: 'phone', label: t.devicePhone, Icon: Smartphone},
                {id: 'tablet', label: t.deviceTablet, Icon: Tablet},
                {id: 'desktop', label: t.deviceDesktop, Icon: Monitor},
              ] as const
            ).map(({id, label, Icon}) => {
              const active = devicePreset === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeDevice(id)}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
                    active
                      ? 'bg-[#E6C200] dark:bg-[#F5D900] text-[#090909] shadow-[0_2px_10px_rgba(245,217,0,0.32)]'
                      : 'text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#171717] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* End: Orientation + Zoom + Reload + Fullscreen */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {devicePreset !== 'desktop' && (
            <button
              type="button"
              onClick={onToggleOrientation}
              title={
                orientation === 'portrait'
                  ? t.orientationLandscape
                  : t.orientationPortrait
              }
              aria-label={
                orientation === 'portrait'
                  ? t.orientationLandscape
                  : t.orientationPortrait
              }
              className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-black/[0.08] dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.05] px-2.5 text-[11px] font-mono font-bold text-[#171717] dark:text-white/85 hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 active:scale-95 transition-all cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900]" />
              <span className="hidden md:inline">
                {orientation === 'portrait'
                  ? t.orientationPortrait
                  : t.orientationLandscape}
              </span>
            </button>
          )}

          {devicePreset !== 'desktop' && (
            <div className="inline-flex items-center gap-0.5 rounded-xl bg-black/[0.06] dark:bg-black/50 border border-black/[0.08] dark:border-white/[0.1] p-0.5">
              {(
                [
                  {id: 'fit', label: t.zoomFit},
                  {id: '75', label: '75%'},
                  {id: '100', label: '100%'},
                ] as const
              ).map(({id, label}) => {
                const active = zoom === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeZoom(id)}
                    className={`min-h-[30px] px-2 rounded-lg font-mono text-[10.5px] font-bold transition-all active:scale-95 cursor-pointer ${
                      active
                        ? 'bg-[#E6C200]/22 dark:bg-[#F5D900]/18 text-[#171717] dark:text-[#F5D900]'
                        : 'text-[#5C5C66] dark:text-[#A4A4B0] hover:text-[#171717] dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={handleTriggerReload}
            title={t.reloadPreview}
            aria-label={t.reloadPreview}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.05] px-2 text-[11px] font-bold text-[#171717] dark:text-white/85 hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 active:scale-95 transition-all cursor-pointer"
          >
            <RotateCcw
              className={`h-3.5 w-3.5 text-[#B89B00] dark:text-[#F5D900] transition-transform duration-300 ${
                reloadSpin ? '-rotate-180' : ''
              }`}
            />
            <span className="hidden lg:inline">{t.reloadPreview}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? t.exitFullscreen : t.fullscreen}
            aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl border border-black/[0.08] dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.05] text-[#171717] dark:text-white/85 hover:border-[#E6C200]/60 dark:hover:border-[#F5D900]/50 active:scale-95 transition-all cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Preview Canvas Stage */}
      <div
        ref={stageContainerRef}
        dir="ltr"
        className="ios-scroll-area relative flex-1 min-h-0 w-full overflow-auto flex items-center justify-center p-2.5 sm:p-4 bg-[radial-gradient(circle_at_center,rgba(245,217,0,0.05)_0%,transparent_68%)] bg-[#ECEEF2] dark:bg-[#080A0F]/80"
      >
        {devicePreset === 'desktop' ? (
          <div className="w-full h-full min-h-[210px] rounded-2xl overflow-hidden border border-black/10 dark:border-white/[0.12] shadow-2xl flex flex-col bg-white">
            {/* Subtle Desktop Browser Micro Bar */}
            <div className="h-7 px-3 bg-[#F3F4F6] dark:bg-[#141720] border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
              </div>
              <span className="font-mono text-[10px] text-[#5C5C66] dark:text-white/50 truncate">
                localhost:3000 · live
              </span>
              <span className="w-8" />
            </div>
            <iframe
              title="Live Code Preview"
              sandbox="allow-scripts allow-modals"
              referrerPolicy="no-referrer"
              srcDoc={compiledDoc}
              className="w-full flex-1 min-h-0 border-0 bg-white block"
            />
          </div>
        ) : (
          frameDimensions && (
            <div
              className="flex items-center justify-center shrink-0"
              style={{
                width: Math.round((frameDimensions.width + 20) * scaleFactor),
                height: Math.round(
                  (frameDimensions.height + (devicePreset === 'phone' ? 46 : 28)) *
                    scaleFactor,
                ),
              }}
            >
              <div
                style={{
                  width: frameDimensions.width + 20,
                  height:
                    frameDimensions.height + (devicePreset === 'phone' ? 46 : 28),
                  transform: `scale(${scaleFactor})`,
                  transformOrigin: 'center center',
                }}
                className={`studio-device-bezel relative flex flex-col bg-[#111319] border border-white/15 p-2.5 will-change-transform transition-transform duration-200 ${
                  devicePreset === 'phone' ? 'rounded-[38px]' : 'rounded-[26px]'
                }`}
              >
                {/* Realistic Phone Status Bar / Tablet Top Camera */}
                {devicePreset === 'phone' ? (
                  <div className="h-6 px-4 flex items-center justify-between text-[10px] font-mono font-bold text-white/85 shrink-0 select-none">
                    <span>9:41</span>
                    <span className="h-3.5 w-20 rounded-full bg-black/90 border border-white/10 shadow-inner" />
                    <span className="inline-flex items-center gap-1.5 text-white/85">
                      <Wifi className="h-3 w-3" />
                      <span className="inline-flex items-center rounded-[3px] border border-white/60 px-[2px] py-[1px]">
                        <span className="h-1.5 w-2.5 rounded-[1px] bg-emerald-400 block" />
                      </span>
                    </span>
                  </div>
                ) : (
                  <div className="h-3 flex items-center justify-center shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                  </div>
                )}

                {/* Sandboxed Device Screen */}
                <div
                  className={`flex-1 min-h-0 overflow-hidden bg-white ${
                    devicePreset === 'phone' ? 'rounded-[26px]' : 'rounded-[16px]'
                  }`}
                >
                  <iframe
                    title="Live Device Preview"
                    sandbox="allow-scripts allow-modals"
                    referrerPolicy="no-referrer"
                    srcDoc={compiledDoc}
                    className="w-full h-full border-0 bg-white block"
                  />
                </div>

                {/* Bottom Home Gesture Bar */}
                {devicePreset === 'phone' && (
                  <div className="h-3.5 flex items-center justify-center shrink-0">
                    <span className="h-1 w-24 rounded-full bg-white/30" />
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
};
