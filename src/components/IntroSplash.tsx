import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BRAND_LOGO_IMAGE, BRAND_NAME } from '../types';

interface IntroSplashProps {
  onComplete?: () => void;
}

const DISPLAY_DURATION_MS = 2200;
const REDUCED_MOTION_DURATION_MS = 350;
const BRAND_LETTERS = Array.from(BRAND_NAME);

export function IntroSplash({ onComplete }: IntroSplashProps) {
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(Boolean(prefersReduced));

    const timer = window.setTimeout(
      () => {
        setVisible(false);
      },
      prefersReduced ? REDUCED_MOTION_DURATION_MS : DISPLAY_DURATION_MS,
    );

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="vbazaar-intro-splash"
          role="presentation"
          onClick={() => setVisible(false)}
          initial={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={
            reducedMotion
              ? { opacity: 0, transition: { duration: 0.25 } }
              : {
                  opacity: 0,
                  scale: 1.06,
                  filter: 'blur(22px)',
                  transition: {
                    duration: 0.85,
                    ease: [0.22, 1, 0.36, 1],
                  },
                }
          }
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden select-none cursor-pointer bg-botanical-hero"
        >
          {/* Soft Botanical Moss & Warm Ivory Light Blooms */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[46rem] h-[46rem] rounded-full bg-[radial-gradient(circle,rgba(143,174,104,0.34)_0%,rgba(65,94,50,0.16)_42%,transparent_72%)] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-36 left-1/2 -translate-x-1/2 w-[44rem] h-[44rem] rounded-full bg-[radial-gradient(circle,rgba(232,235,229,0.22)_0%,rgba(126,152,90,0.24)_40%,transparent_72%)] blur-3xl"
          />

          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: [0.95, 1.06, 1] }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0"
          >
            <motion.div
              animate={{ x: [-24, 24, -12], y: [-16, 18, -10] }}
              transition={{ duration: 4.5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
              className="absolute top-1/3 left-1/3 w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(232,235,229,0.2)_0%,transparent_70%)] blur-2xl"
            />
            <motion.div
              animate={{ x: [22, -22, 10], y: [18, -16, 12] }}
              transition={{ duration: 5, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
              className="absolute bottom-1/3 right-1/3 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(167,196,125,0.26)_0%,transparent_70%)] blur-2xl"
            />
          </motion.div>

          {/* Center Stage: ONLY Logo + "V-Bazaar" */}
          <motion.div
            exit={
              reducedMotion
                ? { opacity: 0, transition: { duration: 0.2 } }
                : {
                    opacity: 0,
                    y: -8,
                    scale: 1.08,
                    filter: 'blur(14px)',
                    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
                  }
            }
            className="relative z-10 flex flex-col items-center justify-center px-6"
          >
            {/* Emblem Stage with Soft Expanding Rings */}
            <div className="relative flex items-center justify-center mb-7">
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.55, opacity: 0 }}
                animate={{ scale: [0.55, 1.4], opacity: [0, 0.45, 0] }}
                transition={{ duration: 1.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border border-white/40"
              />
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.72, opacity: 0, rotate: -30 }}
                animate={{ scale: 1, opacity: 1, rotate: 18 }}
                transition={{ duration: 1.8, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute w-36 h-36 sm:w-44 sm:h-44 rounded-[2.2rem] border border-white/20"
              />

              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 0.85 }}
                transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute w-32 h-32 sm:w-36 sm:h-36 rounded-3xl bg-[radial-gradient(circle,rgba(232,235,229,0.42)_0%,rgba(143,174,104,0.12)_65%,transparent_100%)] blur-xl"
              />

              {/* V-Bazaar Logo Tile */}
              <motion.div
                initial={{ opacity: 0, scale: 0.68, y: 14, filter: 'blur(10px)' }}
                animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[2rem] p-[3px] bg-gradient-to-br from-white/75 via-white/30 to-white/10 shadow-[0_24px_60px_rgba(10,18,12,0.45)]"
              >
                <div className="relative w-full h-full rounded-[1.82rem] overflow-hidden bg-[#1B365D]">
                  <img
                    src={BRAND_LOGO_IMAGE}
                    alt={BRAND_NAME}
                    className="w-full h-full object-cover"
                  />
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: '-140%', opacity: 0 }}
                    animate={{ x: '170%', opacity: [0, 0.85, 0] }}
                    transition={{ duration: 0.95, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-24 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  />
                </div>
              </motion.div>
            </div>

            {/* Staggered Letter-by-Letter "V-Bazaar" Reveal */}
            <div
              aria-label={BRAND_NAME}
              className="overflow-hidden py-1 flex items-baseline justify-center"
            >
              {BRAND_LETTERS.map((char, idx) => (
                <motion.span
                  key={`${char}-${idx}`}
                  initial={{ y: '115%', opacity: 0, filter: 'blur(6px)' }}
                  animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                  transition={{
                    duration: 0.66,
                    delay: 0.48 + idx * 0.048,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="font-display text-5xl sm:text-7xl font-bold tracking-[-0.03em] text-white inline-block drop-shadow-[0_8px_24px_rgba(12,24,14,0.3)]"
                >
                  {char}
                </motion.span>
              ))}
            </div>

            {/* Subtle Luminous Accent Line */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.72, delay: 0.92, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent via-white/75 to-transparent origin-center"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
