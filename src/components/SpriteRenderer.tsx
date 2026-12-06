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
  accessory?: PetAccessoryId;
  animationsEnabled?: boolean;
  size?: number;
  onClick?: () => void;
  ariaLabel?: string;
}

const ACCESSORY_COLORS: Record<Exclude<PetAccessoryId, 'none'>, string> = {
  leaf_crown: '#F6C8D7',
  pastel_scarf: '#B9E4CF',
  gold_star: '#F9D99A',
};

export const SpriteRenderer: React.FC<SpriteRendererProps> = ({
  speciesId,
  emotionalState = 'neutral',
  overrideAnimation = null,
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
      className="pixel-sprite relative inline-block select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D2424] rounded-lg cursor-pointer"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${species.spritesheetPath})`,
        backgroundSize: `${bgWidth}px ${bgHeight}px`,
        backgroundPosition: `${posX}px ${posY}px`,
        backgroundRepeat: 'no-repeat',
      }}
    >
      {accessory !== 'none' && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 w-4 h-4 border-2 border-[#2D2424] rounded-sm"
          style={{ backgroundColor: ACCESSORY_COLORS[accessory] }}
        />
      )}
    </button>
  );
};
