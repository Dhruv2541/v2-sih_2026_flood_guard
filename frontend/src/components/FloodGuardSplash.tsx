import React, { useEffect, useRef, useState } from 'react';
import { animate, useMotionValue } from 'motion/react';
import * as m from 'motion/react-m';

interface FloodGuardSplashProps {
  onOpened: () => void;
}

type Stage = 'dark' | 'strike' | 'handoff' | 'skip' | 'done';

const WORD = 'FloodGuard';
const LETTERS = WORD.split('');
const FIRST_STRIKE = 0.2;
const STRIKE_EVERY = 0.08;
const STRIKE_DUR = 0.36;
const DOT_DROP = 0.36;
const HOLD = 0.55;
const FLIGHT = 0.78;

const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const dropletsFor = (seed: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI * (0.12 + 0.76 * rand(seed * 31 + i));
    const speed = 38 + 68 * rand(seed * 17 + i * 3);
    const round = (v: number) => Math.round(v * 10) / 10;
    return {
      x: round(Math.cos(angle) * speed),
      y: round(Math.sin(angle) * speed),
      fall: round(24 + 40 * rand(seed * 7 + i * 11)),
      size: round(2 + 2.4 * rand(seed * 5 + i)),
      duration: round(0.45 + 0.28 * rand(seed * 13 + i * 5)),
    };
  });

type Droplet = ReturnType<typeof dropletsFor>[number];

const SplashDroplet: React.FC<{ droplet: Droplet; at: number; go: boolean }> = ({
  droplet,
  at,
  go,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const animRef = useRef<Animation | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!go || !node || animRef.current) return;
    animRef.current = node.animate(
      [
        { opacity: 0, transform: 'translate(0px, 0px)', offset: 0, easing: 'ease-out' },
        { opacity: 0.95, transform: 'translate(0px, 0px)', offset: 0.04, easing: 'ease-out' },
        {
          opacity: 0.9,
          transform: `translate(${droplet.x * 0.6}px, ${droplet.y * 0.6}px)`,
          offset: 0.42,
          easing: 'ease-out',
        },
        {
          opacity: 0,
          transform: `translate(${droplet.x}px, ${droplet.y + droplet.fall}px)`,
          offset: 1,
        },
      ],
      { duration: droplet.duration * 1000, delay: at * 1000, fill: 'both' },
    );
  }, [go, droplet, at]);

  useEffect(() => {
    return () => {
      animRef.current?.cancel();
      animRef.current = null;
    };
  }, []);

  return (
    <span
      ref={ref}
      style={{ opacity: 0, width: droplet.size, height: droplet.size }}
      className="fg-splash-droplet absolute rounded-full"
    />
  );
};

export const FloodGuardSplash: React.FC<FloodGuardSplashProps> = ({ onOpened }) => {
  const [stage, setStage] = useState<Stage>('dark');
  const wordRef = useRef<HTMLDivElement>(null);
  const shakeX = useMotionValue(0);
  const openedRef = useRef(false);
  const skipRef = useRef<() => void>(() => {});

  const strikeAt = (index: number) => FIRST_STRIKE + index * STRIKE_EVERY;
  const impactAt = (index: number) => strikeAt(index) + STRIKE_DUR * 0.35;
  const dotAt = strikeAt(LETTERS.length) + 0.04;
  const dotImpact = dotAt + DOT_DROP;
  const handoffAt = dotImpact + HOLD;
  const go = stage === 'strike' || stage === 'handoff';

  useEffect(() => {
    if (openedRef.current) return;
    const timers: number[] = [];
    const later = (sec: number, run: () => void) => timers.push(window.setTimeout(run, sec * 1000));
    let cancelled = false;

    const open = () => {
      if (openedRef.current) return;
      openedRef.current = true;
      onOpened();
    };

    const finish = () => {
      document.documentElement.removeAttribute('data-fg-splash');
      setStage('done');
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      later(0, () => {
        open();
        finish();
      });
      return () => timers.forEach((id) => window.clearTimeout(id));
    }

    document.documentElement.setAttribute('data-fg-splash', 'on');

    let handed = false;
    const handoff = () => {
      if (handed || cancelled) return;
      handed = true;
      const word = wordRef.current;
      const logo = document.querySelector<HTMLElement>('.fg-nav-logo-target');

      setStage('handoff');
      open();

      if (!word || !logo) {
        later(0.32, finish);
        return;
      }

      const from = word.getBoundingClientRect();
      const to = logo.getBoundingClientRect();
      const scale = to.height > 0 && from.height > 0 ? Math.max(0.14, to.height / from.height) : 0.2;

      animate(
        word,
        {
          x: [0, to.left - from.left],
          y: [0, to.top - from.top],
          scale: [1, scale],
        },
        { duration: FLIGHT, ease: [0.7, 0, 0.2, 1] },
      ).then(finish);
    };

    const jolt = (strength: number) => {
      animate(shakeX, [0, -strength, strength * 0.55, 0], { duration: 0.14 });
    };

    let started = false;
    const start = () => {
      if (started || cancelled) return;
      started = true;
      setStage('strike');
      LETTERS.forEach((_, idx) => later(impactAt(idx), () => jolt(1.2)));
      later(dotImpact, () => jolt(2.4));
      later(handoffAt, handoff);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) start();
      });
    }
    later(0.45, start);

    const handleSkip = () => {
      if (handed) return;
      handed = true;
      started = true;
      timers.forEach((id) => window.clearTimeout(id));
      timers.length = 0;
      setStage('skip');
      open();
      later(0.28, finish);
    };

    skipRef.current = handleSkip;
    window.addEventListener('keydown', handleSkip, { once: true });

    // Failsafe so splash never traps the user
    later(5.5, finish);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('keydown', handleSkip);
      document.documentElement.removeAttribute('data-fg-splash');
    };
  }, [onOpened, shakeX]);

  if (stage === 'done') return null;

  return (
    <div
      aria-hidden="true"
      onPointerDown={() => skipRef.current()}
      className="fg-splash fixed inset-0 z-[100] grid cursor-pointer place-items-center"
    >
      <m.div
        initial={{ opacity: 1 }}
        animate={{ opacity: stage === 'handoff' || stage === 'skip' ? 0 : 1 }}
        transition={{ duration: stage === 'skip' ? 0.25 : FLIGHT * 0.85, ease: 'easeInOut' }}
        className="absolute inset-0 bg-[var(--background)]"
      />

      <m.div
        initial={{ opacity: 0, scale: 0.82 }}
        animate={{ opacity: stage === 'strike' ? 1 : 0, scale: stage === 'strike' ? 1 : 1.18 }}
        transition={{ duration: stage === 'strike' ? handoffAt : 0.4, ease: 'easeOut' }}
        className="fg-splash-glow absolute size-[66vmin] rounded-full pointer-events-none"
      />

      <m.div
        style={{ x: shakeX }}
        animate={{ opacity: stage === 'skip' ? 0 : 1 }}
        transition={{ duration: 0.18 }}
        className="relative flex flex-col items-center"
      >
        <div
          ref={wordRef}
          className="fg-splash-word font-heading font-extrabold tracking-[-0.045em] text-[var(--text-primary)] relative flex origin-top-left leading-none select-none"
        >
          {/* Baseline hairline the letters settle against */}
          <m.span
            initial={{ opacity: 0, scaleX: 0.4 }}
            animate={{ opacity: stage === 'strike' ? 1 : 0, scaleX: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="absolute inset-x-[-5%] bottom-[0.02em] h-px bg-[var(--border-strong)]"
          />

          {LETTERS.map((letter, index) => (
            <span key={`${letter}-${index}`} className="relative inline-block">
              <m.span
                initial={{ opacity: 0 }}
                animate={
                  go
                    ? {
                        opacity: 1,
                        y: ['-0.28em', '0em', '0em'],
                        scaleY: [1.08, 0.88, 1],
                        scaleX: [0.96, 1.08, 1],
                      }
                    : { opacity: 0 }
                }
                transition={{
                  opacity: { duration: 0.05, delay: strikeAt(index) },
                  y: { duration: STRIKE_DUR, delay: strikeAt(index), times: [0, 0.35, 1], ease: 'easeOut' },
                  scaleY: { duration: STRIKE_DUR, delay: strikeAt(index), times: [0, 0.35, 1] },
                  scaleX: { duration: STRIKE_DUR, delay: strikeAt(index), times: [0, 0.35, 1] },
                }}
                className="inline-block origin-bottom"
              >
                {letter}
              </m.span>

              <m.span
                initial={{ opacity: 0 }}
                animate={go ? { opacity: [0, 0.9, 0] } : { opacity: 0 }}
                transition={{ duration: 0.45, delay: impactAt(index), times: [0, 0.16, 1] }}
                className="fg-splash-ripple absolute inset-x-[-20%] bottom-[-0.06em] h-[0.14em]"
              />

              <span className="pointer-events-none absolute bottom-[0.08em] left-1/2 size-0">
                {dropletsFor(index + 1, 5).map((d, di) => (
                  <SplashDroplet key={di} droplet={d} at={impactAt(index)} go={go} />
                ))}
              </span>
            </span>
          ))}

          {/* Accent dot lands last and glows as the FloodGuard beacon */}
          <span className="relative inline-block">
            <m.span
              initial={{ opacity: 0 }}
              animate={
                go
                  ? { opacity: 1, y: ['-1.35em', '0em', '-0.05em', '0em'] }
                  : { opacity: 0 }
              }
              transition={{
                opacity: { duration: 0.05, delay: dotAt },
                y: { duration: DOT_DROP + 0.16, delay: dotAt, times: [0, 0.72, 0.86, 1], ease: 'easeIn' },
              }}
              className="fg-beacon-dot inline-block text-[var(--accent)]"
            >
              .
            </m.span>
            <span className="pointer-events-none absolute bottom-[0.08em] left-1/2 size-0">
              {dropletsFor(99, 10).map((d, di) => (
                <SplashDroplet key={di} droplet={d} at={dotImpact} go={go} />
              ))}
            </span>
          </span>
        </div>

        <m.p
          initial={{ opacity: 0, letterSpacing: '0.24em' }}
          animate={{
            opacity: stage === 'strike' ? 1 : 0,
            letterSpacing: stage === 'strike' ? '0.14em' : '0.24em',
          }}
          transition={{
            duration: stage === 'strike' ? 0.65 : 0.2,
            delay: stage === 'strike' ? dotImpact - 0.12 : 0,
          }}
          className="font-mono text-[11px] sm:text-xs uppercase text-[var(--text-muted)] absolute top-[calc(100%+22px)] text-center px-4 w-[min(90vw,640px)] leading-relaxed"
        >
          Your shield against rising waters.
        </m.p>
      </m.div>
    </div>
  );
};

