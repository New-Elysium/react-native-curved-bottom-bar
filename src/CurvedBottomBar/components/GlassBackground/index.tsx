import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Platform, View, processColor } from 'react-native';

/**
 * Optional integration with Apple's Liquid Glass effect introduced in iOS 26.
 *
 * The native material is provided by the optional peer dependency
 * `expo-glass-effect`. When that package is not installed, when the host
 * platform is not iOS, or when the running iOS version is below 26, this
 * component falls back to a plain `View` so behaviour is unchanged.
 *
 * Consumers opt in via the `glassEffectEnabled` prop on the navigator. When
 * the effect is active an opaque `bgColor` is automatically rendered
 * translucent (see `applyGlassAlpha`) so the SVG fill does not occlude the
 * glass material underneath.
 */
export type GlassEffectStyle = 'regular' | 'clear';

export interface GlassBackgroundProps {
  enabled?: boolean;
  glassEffectStyle?: GlassEffectStyle;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

// Optional require so consumers without expo-glass-effect installed are not
// forced to take on a new native dependency.
type GlassViewComponent = React.ComponentType<{
  style?: StyleProp<ViewStyle>;
  glassEffectStyle?: GlassEffectStyle;
  children?: React.ReactNode;
}>;

let GlassViewImpl: GlassViewComponent | undefined;
try {
  const mod = require('expo-glass-effect') as {
    GlassView?: GlassViewComponent;
  };
  GlassViewImpl = mod?.GlassView;
} catch {
  GlassViewImpl = undefined;
}

const isIOS26OrLater = (): boolean => {
  if (Platform.OS !== 'ios') {
    return false;
  }
  const raw = Platform.Version;
  // `?? '0'` satisfies tsconfig `noUncheckedIndexedAccess`; at runtime
  // `String(raw).split('.')` always has at least one element.
  const major =
    typeof raw === 'number'
      ? raw
      : parseInt(String(raw).split('.')[0] ?? '0', 10);
  return Number.isFinite(major) && major >= 26;
};

export const isLiquidGlassAvailable = (): boolean =>
  Boolean(GlassViewImpl) && isIOS26OrLater();

/**
 * Returns the `expo-glass-effect` `GlassView` component when the optional peer
 * dependency is installed, `undefined` otherwise. Lets other components
 * (e.g. the glass tab pill) reuse the same native material.
 */
export const getGlassViewImpl = (): GlassViewComponent | undefined =>
  GlassViewImpl;

/**
 * Makes an opaque color translucent so the SVG `bgColor` fill does not sit on
 * top of the Liquid Glass material and hide it.
 *
 * Accepts any React Native color format (`processColor`-parseable: hex,
 * `rgb()`/`rgba()`, named colors, `hsl()`, ...). The rules are:
 * - fully transparent colors are returned unchanged;
 * - colors with an explicit alpha in (0, 1) are preserved as-is (the user
 *   already chose a translucency);
 * - opaque colors are re-emitted as `rgba(r, g, b, 0.15)`;
 * - unparseable values are returned unchanged.
 */
export const applyGlassAlpha = (color: string): string => {
  const parsed = processColor(color);
  if (typeof parsed !== 'number') {
    return color;
  }
  // processColor returns a signed 32-bit ARGB integer; normalize to unsigned
  // and extract the channels arithmetically (bitwise ops trip `no-bitwise`).
  const argb = parsed < 0 ? parsed + 0x100000000 : parsed;
  const a = Math.floor(argb / 0x1000000);
  const r = Math.floor(argb / 0x10000) % 0x100;
  const g = Math.floor(argb / 0x100) % 0x100;
  const b = argb % 0x100;
  // Fully transparent, or an explicit user translucency: keep as-is.
  if (a === 0 || (a > 0 && a < 255)) {
    return color;
  }
  // Opaque: re-emit with a light tint so the glass shows through.
  return `rgba(${r}, ${g}, ${b}, 0.15)`;
};

const GlassBackground: React.FC<GlassBackgroundProps> = ({
  enabled,
  glassEffectStyle,
  style,
  children,
}) => {
  if (enabled && GlassViewImpl && isIOS26OrLater()) {
    const GlassView = GlassViewImpl;
    return (
      <GlassView style={style} glassEffectStyle={glassEffectStyle}>
        {children}
      </GlassView>
    );
  }
  return <View style={style}>{children}</View>;
};

export default GlassBackground;
