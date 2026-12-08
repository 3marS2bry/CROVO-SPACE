import React, { useState } from 'react';
import { Bot } from 'lucide-react';

export type AiChipSize = 'xs' | 'sm' | 'md';

interface AiStickerBadgeProps {
  size?: AiChipSize;
  className?: string;
}

const CHIP_SPECS: Record<AiChipSize, { dimClass: string; px: number; useHiRes: boolean }> = {
  xs: { dimClass: 'w-4 h-4 sm:w-[18px] sm:h-[18px]', px: 18, useHiRes: false },
  sm: { dimClass: 'w-5 h-5 sm:w-[22px] sm:h-[22px]', px: 22, useHiRes: false },
  md: { dimClass: 'w-6 h-6 sm:w-7 sm:h-7', px: 28, useHiRes: true },
};

export const AiStickerBadge: React.FC<AiStickerBadgeProps> = ({ size = 'sm', className = '' }) => {
  const [chipFailed, setChipFailed] = useState(false);
  const spec = CHIP_SPECS[size];

  const webpSrcSet = spec.useHiRes
    ? '/assets/idris/ai-chip-128.webp 1x, /assets/idris/ai-chip-256.webp 2x'
    : '/assets/idris/ai-chip-64.webp 1x, /assets/idris/ai-chip-128.webp 2x';
  const pngSrc = spec.useHiRes
    ? '/assets/idris/ai-chip-128.png'
    : '/assets/idris/ai-chip-64.png';

  if (chipFailed) {
    return (
      <img
        aria-hidden="true"
        src="/assets/aistudio/image_f11b4b68-16d5-4795-a496-b89619fbac20_83448507.jpg"
        alt=""
        width={spec.px}
        height={spec.px}
        className={`pointer-events-none select-none object-contain rounded-lg drop-shadow-[1px_3px_5px_rgba(30,41,59,0.28)] z-10 ${spec.dimClass} ${className}`}
      />
    );
  }

  return (
    <picture
      aria-hidden="true"
      className={`pointer-events-none select-none inline-flex items-center justify-center z-10 ${spec.dimClass} ${className}`}
    >
      <source srcSet={webpSrcSet} type="image/webp" />
      <img
        src={pngSrc}
        alt=""
        width={spec.px}
        height={spec.px}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setChipFailed(true)}
        className="w-full h-full object-contain drop-shadow-[1px_3px_5px_rgba(30,41,59,0.3)] -rotate-6"
      />
    </picture>
  );
};

export type IdrisAvatarSize = 'xs' | 'sm' | 'md' | 'lg';

interface IdrisAvatarProps {
  size?: IdrisAvatarSize;
  withSticker?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<
  IdrisAvatarSize,
  { box: string; radius: string; px: number; stickerPos: string; chipSize: AiChipSize }
> = {
  xs: {
    box: 'w-5 h-5',
    radius: 'rounded-lg',
    px: 20,
    stickerPos: '-top-2 -left-2',
    chipSize: 'xs',
  },
  sm: {
    box: 'w-7 h-7',
    radius: 'rounded-xl',
    px: 28,
    stickerPos: '-top-2 -left-2',
    chipSize: 'xs',
  },
  md: {
    box: 'w-10 h-10',
    radius: 'rounded-2xl',
    px: 40,
    stickerPos: '-top-2.5 -left-2.5',
    chipSize: 'md',
  },
  lg: {
    box: 'w-12 h-12',
    radius: 'rounded-2xl',
    px: 48,
    stickerPos: '-top-2.5 -left-2.5',
    chipSize: 'md',
  },
};

export const IdrisAvatar: React.FC<IdrisAvatarProps> = ({
  size = 'md',
  withSticker = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const spec = SIZE_CLASSES[size];

  const useLargeAsset = size === 'md' || size === 'lg';
  const webpSrcSet = useLargeAsset
    ? '/assets/idris/idris-avatar-128.webp 1x, /assets/idris/idris-avatar-256.webp 2x'
    : '/assets/idris/idris-avatar-64.webp 1x, /assets/idris/idris-avatar-128.webp 2x';
  const pngSrc = useLargeAsset
    ? '/assets/idris/idris-avatar-128.png'
    : '/assets/idris/idris-avatar-64.png';

  return (
    <span className={`relative inline-flex shrink-0 overflow-visible ${spec.box} ${className}`}>
      <span
        className={`w-full h-full ${spec.radius} overflow-hidden bg-black border border-white/90 shadow-[3px_4px_10px_rgba(148,163,184,0.45),-2px_-2px_6px_rgba(255,255,255,0.9)] flex items-center justify-center`}
      >
        {!imgFailed ? (
          <picture className="w-full h-full flex items-center justify-center">
            <source srcSet={webpSrcSet} type="image/webp" />
            <img
              src={pngSrc}
              alt="إدريس | IDRIS"
              width={spec.px}
              height={spec.px}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain select-none"
            />
          </picture>
        ) : (
          <Bot className="w-4/6 h-4/6 text-white" />
        )}
      </span>
      {withSticker && (
        <AiStickerBadge size={spec.chipSize} className={`absolute ${spec.stickerPos}`} />
      )}
    </span>
  );
};
