import React, { useEffect, useRef } from 'react';
import { ANIMATION_TOKENS } from '../../design/tokens';
import { AppLanguage, formatNumber } from '../../systems/i18n';

interface AnimatedScoreValueProps {
  value: number;
  language: AppLanguage;
  floor?: number;
  localeOverride?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  as?: 'div' | 'span';
  pulseOnChange?: boolean;
}

function formatDisplayed(val: number, language: AppLanguage, localeOverride?: string): string {
  return localeOverride ? val.toLocaleString(localeOverride) : formatNumber(language, val);
}

/**
 * Isolated 60 FPS score roll-up leaf. Updates DOM textContent and .is-ticking
 * directly inside rAF so score ticks never re-render the parent PlayArena tree.
 */
export const AnimatedScoreValue: React.FC<AnimatedScoreValueProps> = React.memo(
  ({
    value,
    language,
    floor = 0,
    localeOverride,
    className,
    style,
    ariaLabel,
    as = 'div',
    pulseOnChange = false,
  }) => {
    const elRef = useRef<HTMLElement | null>(null);
    const currentRef = useRef<number>(Math.max(floor, value));
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
      const target = Math.max(floor, value);
      const startVal = currentRef.current;
      const el = elRef.current;
      if (!el) {
        currentRef.current = target;
        return;
      }

      if (value === 0 && floor === 0) {
        currentRef.current = 0;
        el.textContent = formatDisplayed(0, language, localeOverride);
        if (pulseOnChange) el.classList.remove('is-ticking');
        return;
      }

      if (startVal === target) {
        el.textContent = formatDisplayed(target, language, localeOverride);
        return;
      }

      const delta = Math.abs(target - startVal);
      const duration = delta >= 220 ? 320 : ANIMATION_TOKENS.scoreTick.durationMs;
      const startTime = performance.now();
      let rafId = 0;
      let pulseRaf = 0;

      if (pulseOnChange) {
        el.classList.remove('is-ticking');
        pulseRaf = window.requestAnimationFrame(() => {
          elRef.current?.classList.add('is-ticking');
        });
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          elRef.current?.classList.remove('is-ticking');
        }, ANIMATION_TOKENS.scoreTick.durationMs);
      }

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextVal = Math.round(startVal + (target - startVal) * eased);
        currentRef.current = nextVal;
        if (elRef.current) {
          elRef.current.textContent = formatDisplayed(nextVal, language, localeOverride);
        }
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          currentRef.current = target;
          if (elRef.current) {
            elRef.current.textContent = formatDisplayed(target, language, localeOverride);
          }
        }
      };

      rafId = window.requestAnimationFrame(step);
      return () => {
        window.cancelAnimationFrame(rafId);
        if (pulseRaf) window.cancelAnimationFrame(pulseRaf);
      };
    }, [value, floor, language, localeOverride, pulseOnChange]);

    useEffect(() => {
      return () => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }, []);

    const initialText = formatDisplayed(Math.max(floor, currentRef.current), language, localeOverride);
    const Tag = as;

    return (
      <Tag
        ref={elRef as React.RefObject<HTMLDivElement & HTMLSpanElement>}
        className={className}
        style={style}
        aria-label={ariaLabel}
      >
        {initialText}
      </Tag>
    );
  }
);
