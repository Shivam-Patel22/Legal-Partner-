'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface FloatingProfileCardProps {
  badge: string;
  title: string;
  subtitle: string;
  meta?: string;
  icon?: ReactNode;
  delay?: number;
  className?: string;
}

export function FloatingProfileCard({
  badge,
  title,
  subtitle,
  meta,
  icon,
  delay = 0.25,
  className = '',
}: FloatingProfileCardProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={prefersReduced ? undefined : { y: -4, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl bg-[#FFFFFF] border border-[#DCD8D1] shadow-[0_14px_34px_-12px_rgba(8,8,8,0.14)] hover:border-[#080808]/40 transition-colors px-4 py-3 text-left max-w-[235px] ${className}`.trim()}
    >
      <div className="flex items-start gap-2.5">
        {icon && (
          <div className="w-8 h-8 rounded-full bg-[#E4F0E8] text-[#438E91] flex items-center justify-center shrink-0 mt-0.5">
            {icon}
          </div>
        )}
        <div className="min-w-0 space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#438E91]">
            {badge}
          </p>
          <p className="text-[13px] font-bold text-[#080808] leading-snug truncate">
            {title}
          </p>
          <p className="text-[12px] text-[#414141] leading-snug truncate">
            {subtitle}
          </p>
          {meta && (
            <p className="text-[11px] font-semibold text-[#080808] pt-0.5">
              {meta}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
