import React, {useState} from 'react';
import {Layers} from 'lucide-react';

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({title, description, action}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="glass-surface rounded-3xl p-8 md:p-12 flex flex-col items-center justify-center text-center max-w-xl mx-auto">
      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden border border-black/[0.08] dark:border-white/10 mb-5 bg-[#FFFFFF] dark:bg-[#090909] shadow-sm flex items-center justify-center">
        {!imgFailed ? (
          <img
            src="/assets/aistudio/download__4__e222c90c.jpg"
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-[#E6C200] dark:text-[#F5D900]">
            <Layers className="h-10 w-10" />
          </div>
        )}
      </div>
      <h3 className="text-lg font-bold text-[#171717] dark:text-[#FFFFFF]">{title}</h3>
      <p className="mt-2 text-sm text-[#777777] dark:text-[#A3A3A3] max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
};

export const CardGridSkeleton: React.FC<{count?: number}> = ({count = 6}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({length: count}).map((_, idx) => (
        <div
          key={idx}
          className="glass-surface rounded-3xl overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-black/[0.06] dark:bg-white/[0.06]" />
          <div className="p-5 space-y-3">
            <div className="h-5 w-2/3 rounded-lg bg-black/[0.08] dark:bg-white/[0.08]" />
            <div className="h-3.5 w-full rounded-lg bg-black/[0.06] dark:bg-white/[0.06]" />
            <div className="h-3.5 w-1/2 rounded-lg bg-black/[0.05] dark:bg-white/[0.05]" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const SafeCoverImage: React.FC<{
  src?: string | null;
  alt: string;
  fallbackIndex?: number;
  className?: string;
}> = ({src, alt, fallbackIndex = 0, className = 'w-full h-full object-cover'}) => {
  const defaultCovers = [
    '/src/assets/images/cover_higgs_layout_1796402865590.jpg',
    '/src/assets/images/cover_higgs_logic_1796402864186.jpg',
    '/src/assets/images/cover_higgs_components_1796402865154.jpg',
    '/src/assets/images/cover_higgs_backend_1796402865066.jpg',
  ];
  const [failed, setFailed] = useState(false);
  const resolvedSrc = src && src.trim() ? src : defaultCovers[fallbackIndex % defaultCovers.length];

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#F7F7F7] dark:bg-[#090909] text-[#E6C200] dark:text-[#F5D900]">
        <Layers className="h-10 w-10 opacity-85" />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
