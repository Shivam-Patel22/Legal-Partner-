import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export const RATING_LABELS: Record<number, string> = {
  1: 'Very Poor',
  2: 'Poor',
  3: 'Average',
  4: 'Good',
  5: 'Excellent',
};

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: number;
  showLabel?: boolean;
  readOnly?: boolean;
}

/**
 * Google-style 5-star rating selector and read-only display.
 */
export function StarRating({
  value,
  onChange,
  size = 24,
  showLabel = true,
  readOnly = false,
}: StarRatingProps) {
  const safeVal = Math.max(0, Math.min(5, Math.round(value)));
  const interactive = !readOnly && Boolean(onChange);

  return (
    <View style={styles.row}>
      <View
        style={styles.stars}
        accessibilityRole={interactive ? 'radiogroup' : 'text'}
        accessibilityLabel={`Rating ${safeVal} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= safeVal;
          const icon = (
            <Star
              size={size}
              color={filled ? colors.brand.star : colors.slate.muted}
              fill={filled ? colors.brand.star : 'transparent'}
            />
          );
          if (!interactive) {
            return (
              <View key={star} style={styles.starStatic}>
                {icon}
              </View>
            );
          }
          return (
            <Pressable
              key={star}
              onPress={() => onChange?.(star)}
              hitSlop={6}
              accessibilityRole="radio"
              accessibilityState={{ checked: safeVal === star }}
              accessibilityLabel={`Rate ${star} out of 5 stars - ${RATING_LABELS[star]}`}
              style={styles.starButton}
            >
              {icon}
            </Pressable>
          );
        })}
      </View>
      {showLabel && (
        <Text style={styles.label}>
          {safeVal > 0
            ? interactive
              ? `${safeVal}/5 – ${RATING_LABELS[safeVal]}`
              : `${safeVal}/5`
            : 'Select a rating'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  starStatic: {
    padding: 1,
  },
  starButton: {
    padding: 4,
  },
  label: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
});
