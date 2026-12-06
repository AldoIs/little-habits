import React, { useEffect, useState } from 'react';
import { getPetSpecies, mapEmotionalStateToAnimation } from '@/domain/pets/petEngine';
import type {
  PetAccessoryId,
  PetAnimationState,
  PetEmotionalState,
  PetSpeciesId,
} from '@/domain/pets/types';

interface SpriteRendererProps {
  speciesId: PetSpeciesId;
  emotionalState?: PetEmotionalState;
  overrideAnimation?: PetAnimationState | null;
  reactionEffect?: 'heart' | 'snack' | null;
  accessory?: PetAccessoryId;
  animationsEnabled?: boolean;
  size?: number;
  onClick?: () => void;
  ariaLabel?: string;
}

const PixelHeartSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 11 10"
    shapeRendering="crispEdges"
    className={className}
  >
    <path
      fill="#2D2424"
      d="M2 0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1z"
    />
    <path
      fill="#F472B6"
      d="M2 1h2v1h1v1h1V2h1V1h2v1h1v3H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V2h1z"
    />
    <rect x="2" y="2" width="1" height="1" fill="#FFFDF8" />
    <rect x="3" y="2" width="1" height="1" fill="#FBCFE8" />
  </svg>
);

const PixelAccessoryOverlay: React.FC<{ accessory: Exclude<PetAccessoryId, 'none'> }> = ({
  accessory,
}) => {
  if (accessory === 'leaf_crown') {
    return <PixelHeartSvg className="absolute -top-2 -right-2 w-7 h-7 drop-shadow-sm" />;
  }

  if (accessory === 'pastel_scarf') {
    // Detailed pixel-art bow / ribbon
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 13 9"
        shapeRendering="crispEdges"
        className="absolute -top-2 -right-2 w-8 h-6 drop-shadow-sm"
      >
        <path
          fill="#2D2424"
          d="M1 0h3v1h1v1h3V1h1V0h3v1h1v4h-1v1h-2v2H8V6H5v2H3V6H1V5H0V1h1z"
        />
        <path fill="#6EE7B7" d="M1 1h3v1h1v3H4v1H1V5H1z" />
        <path fill="#6EE7B7" d="M9 1h3v4h-1v1H8V5h1V2z" />
        <rect x="5" y="2" width="3" height="3" fill="#A7F3D0" />
        <rect x="3" y="6" width="1" height="2" fill="#34D399" />
        <rect x="9" y="6" width="1" height="2" fill="#34D399" />
        <rect x="2" y="2" width="1" height="1" fill="#FFFDF8" />
      </svg>
    );
  }

  // gold_star
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 11 11"
      shapeRendering="crispEdges"
      className="absolute -top-2 -right-2 w-7 h-7 drop-shadow-sm"
    >
      <path
        fill="#2D2424"
        d="M5 0h1v3h4v1H9v1H8v2h1v3H7V9H6V8H5v1H4v1H2V7h1V5H2V4H1V3h4z"
      />
      <path
        fill="#FBBF24"
        d="M5 1h1v3h3v1H8v2h1v2H7V8H4v1H2V7h1V5H2V4h3z"
      />
      <rect x="5" y="3" width="1" height="2" fill="#FEF3C7" />
    </svg>
  );
};

export const SpriteRenderer: React.FC<SpriteRendererProps> = ({
  speciesId,
  emotionalState = 'neutral',
  overrideAnimation = null,
  reactionEffect = null,
  accessory = 'none',
  animationsEnabled = true,
  size = 96,
  onClick,
  ariaLabel,
}) => {
  const species = getPetSpecies(speciesId);
  const animState = mapEmotionalStateToAnimation(emotionalState, overrideAnimation);
  const spec = species.animations[animState] ?? species.animations.idle;

  const [frame, setFrame] = useState(0);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const shouldAnimate = animationsEnabled && !prefersReducedMotion;

  useEffect(() => {
    setFrame(0);
    if (!shouldAnimate || spec.frames <= 1) return;

    const intervalMs = Math.max(80, Math.round(1000 / spec.fps));
    const timer = window.setInterval(() => {
      setFrame((prev) => {
        if (spec.loop) {
          return (prev + 1) % spec.frames;
        }
        return prev + 1 < spec.frames ? prev + 1 : prev;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [shouldAnimate, spec.fps, spec.frames, spec.loop, animState, speciesId]);

  const scale = size / species.frameWidth;
  const totalCols = 4;
  const totalRows = 7;

  const bgWidth = totalCols * species.frameWidth * scale;
  const bgHeight = totalRows * species.frameHeight * scale;
  const posX = -(frame * species.frameWidth * scale);
  const posY = -(spec.row * species.frameHeight * scale);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? `${species.name} (${animState})`}
      data-testid="pet-sprite"
      data-species={species.id}
      data-animation={animState}
      className={`pixel-sprite relative inline-block select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D2424] rounded-lg cursor-pointer ${
        reactionEffect && shouldAnimate ? 'animate-pixel-bounce' : ''
      }`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${species.spritesheetPath})`,
        backgroundSize: `${bgWidth}px ${bgHeight}px`,
        backgroundPosition: `${posX}px ${posY}px`,
        backgroundRepeat: 'no-repeat',
      }}
    >
      {accessory !== 'none' && <PixelAccessoryOverlay accessory={accessory} />}
      {reactionEffect === 'heart' && (
        <>
          <PixelHeartSvg className="animate-pixel-float pointer-events-none absolute -top-3 left-1 w-6 h-6" />
          <PixelHeartSvg className="animate-pixel-float pointer-events-none absolute -top-5 right-2 w-7 h-7" />
        </>
      )}
      {reactionEffect === 'snack' && (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 11 11"
            shapeRendering="crispEdges"
            className="animate-pixel-float pointer-events-none absolute -top-4 left-2 w-7 h-7"
          >
            <path
              fill="#2D2424"
              d="M5 0h1v3h4v1H9v1H8v2h1v3H7V9H6V8H5v1H4v1H2V7h1V5H2V4H1V3h4z"
            />
            <path
              fill="#FBBF24"
              d="M5 1h1v3h3v1H8v2h1v2H7V8H4v1H2V7h1V5H2V4h3z"
            />
            <rect x="5" y="3" width="1" height="2" fill="#FEF3C7" />
          </svg>
          <PixelHeartSvg className="animate-pixel-float pointer-events-none absolute -top-3 right-1 w-6 h-6" />
        </>
      )}
    </button>
  );
};
