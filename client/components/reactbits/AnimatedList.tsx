'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface AnimatedListProps<T> {
  items: T[];
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
}

/**
 * React Bits Animated List adapted for Legal Partner dashboards.
 */
export function AnimatedList<T>({
  items,
  keyExtractor,
  renderItem,
  className = 'space-y-3',
}: AnimatedListProps<T>) {
  const prefersReduced = useReducedMotion();

  return (
    <div className={className}>
      {items.map((item, idx) =>
        prefersReduced ? (
          <div key={keyExtractor(item, idx)}>{renderItem(item, idx)}</div>
        ) : (
          <motion.div
            key={keyExtractor(item, idx)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.28) }}
          >
            {renderItem(item, idx)}
          </motion.div>
        )
      )}
    </div>
  );
}
