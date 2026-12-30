import React from 'react';
import { Image, StyleSheet } from 'react-native';

interface BrandLogoProps {
  /** Height in dp. Width scales automatically preserving exact aspect ratio. */
  height?: number;
  /** Render only the official geometric M brand mark (ideal for icons/compact headers). */
  symbolOnly?: boolean;
}

const OFFICIAL_WORDMARK = require('../../../assets/brand/my-legal-team-logo-1.png');
const OFFICIAL_MARK = require('../../../assets/brand/my-legal-team-mark.png');

/** Exact natural aspect ratio of client/public/brand/my-legal-team-logo-1.png (960 × 181). */
const WORDMARK_ASPECT_RATIO = 960 / 181;

/**
 * Official My Legal Team brand logo synced verbatim from:
 * - client/public/brand/my-legal-team-logo-1.png (full wordmark used on live website navbar)
 * - client/app/icon.png (square brand mark)
 */
export function BrandLogo({ height = 30, symbolOnly = false }: BrandLogoProps) {
  if (symbolOnly) {
    return (
      <Image
        source={OFFICIAL_MARK}
        style={[styles.image, { width: height, height }]}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel="My Legal Team"
      />
    );
  }

  const width = Math.round(height * WORDMARK_ASPECT_RATIO);
  return (
    <Image
      source={OFFICIAL_WORDMARK}
      style={[styles.image, { width, height }]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="My Legal Team"
    />
  );
}

const styles = StyleSheet.create({
  image: {
    flexShrink: 0,
  },
});
