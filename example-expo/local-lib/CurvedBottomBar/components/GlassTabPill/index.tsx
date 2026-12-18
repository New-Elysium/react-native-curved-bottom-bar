import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import {
  getGlassViewImpl,
  isLiquidGlassAvailable,
  type GlassEffectStyle,
} from '../GlassBackground';

export interface GlassTabPillProps {
  /** Variant of the Liquid Glass material. Defaults to `'regular'`. */
  glassEffectStyle?: GlassEffectStyle;
  /** Height of the pill in unscaled pixels. Defaults to `36`. */
  height?: number;
  /** Corner radius of the pill. Defaults to `height / 2` (capsule shape). */
  borderRadius?: number;
  /**
   * Background color used when the native glass material is unavailable
   * (non-iOS, iOS < 26, or `expo-glass-effect` not installed).
   * Defaults to `'rgba(120,120,128,0.2)'`.
   */
  fallbackColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * The Liquid Glass pill rendered behind the active tab.
 *
 * Uses the native `GlassView` from the optional peer dependency
 * `expo-glass-effect` when running on iOS 26+; otherwise renders a
 * translucent fallback `View` so the selection effect still reads on
 * Android, older iOS versions, and projects without the native module.
 *
 * The pill is sized by its parent — an animated track whose width and
 * translateX follow the active tab — so it stretches to fill the track,
 * inset by `marginHorizontal`, and is capped at `maxWidth`.
 */
const GlassTabPill: React.FC<GlassTabPillProps> = ({
  glassEffectStyle = 'regular',
  height = 36,
  borderRadius,
  fallbackColor = 'rgba(120,120,128,0.2)',
  style,
}) => {
  const resolvedBorderRadius = borderRadius ?? height / 2;
  const GlassView = getGlassViewImpl();

  const pillStyle: ViewStyle = {
    height,
    borderRadius: resolvedBorderRadius,
    flex: 1,
    marginHorizontal: 4,
    maxWidth: 120,
  };

  if (GlassView && isLiquidGlassAvailable()) {
    return (
      <GlassView
        style={[pillStyle, style]}
        glassEffectStyle={glassEffectStyle}
      />
    );
  }

  return (
    <View style={[pillStyle, { backgroundColor: fallbackColor }, style]} />
  );
};

export default GlassTabPill;
