import type {
  BottomTabNavigationOptions,
  BottomTabNavigationProp,
} from '@react-navigation/bottom-tabs';
import type { ParamListBase, RouteProp } from '@react-navigation/native';
import type React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { GlassEffectStyle } from '../GlassBackground';

export interface ICurvedBottomBarRef {
  setVisible: (visible: boolean) => void;
}

type CircleRenderProps = {
  routeName: string;
  selectedTab: string;
  navigate: (selectedTab: string, params?: Record<string, unknown>) => void;
};

/**
 * Configuration for the Liquid Glass pill rendered behind the active tab
 * (see the `glassTabEffect` prop).
 */
export interface GlassTabEffectConfig {
  /** Variant of the Liquid Glass material. Defaults to `'regular'`. */
  style?: GlassEffectStyle;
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
}

/**
 * Configuration for the Liquid Glass bar background (see the
 * `glassEffectEnabled` prop).
 */
export interface GlassEffectConfig {
  /** Variant of the Liquid Glass material. Overrides `glassEffectStyle`. */
  style?: GlassEffectStyle;
  /**
   * Height of the glass surface in unscaled pixels. Defaults to the full
   * tab-bar height (bottom-anchored). Use when the auto-fit needs adjusting.
   */
  height?: number;
  /**
   * Inset of the glass surface from the bar edges in unscaled pixels,
   * applied to left, right, bottom and top. Defaults to `0`.
   */
  inset?: number;
  /**
   * Top corner radius of the glass surface in unscaled pixels. Defaults to
   * `scale(20)` when `borderTopLeftRight` is set, `0` otherwise.
   */
  borderRadius?: number;
}

/**
 * Props for CurvedBottomBar.Navigator and CurvedBottomBarExpo.Navigator.
 *
 * height is clamped to [50, 90] and circleWidth to [50, 60] at runtime;
 * plain `number` is used here to avoid noisy literal-union errors for consumers.
 */
export interface NavigatorBottomBarProps {
  type?: 'DOWN' | 'UP';
  circlePosition?: 'CENTER' | 'LEFT' | 'RIGHT';
  style?: StyleProp<ViewStyle>;
  /** Shadow styling. Not supported in Expo — use CurvedBottomBarExpo instead. */
  shadowStyle?: StyleProp<ViewStyle>;
  width?: number;
  height?: number;
  borderTopLeftRight?: boolean;
  circleWidth?: number;
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
  initialRouteName: string;
  defaultScreenOptions?: BottomTabNavigationOptions;
  renderCircle: (props: CircleRenderProps) => React.ReactElement;
  tabBar?: (props: CircleRenderProps) => React.ReactElement;
  /**
   * Opt-in to Apple's Liquid Glass material (iOS 26+) for the whole bar
   * background. Requires the optional peer dependency `expo-glass-effect`.
   * On unsupported platforms / versions this is a no-op and the tab bar
   * renders with its normal background.
   *
   * Pass `true` for an automatic fit: the glass surface is sized to the bar
   * bounds (top corners follow `borderTopLeftRight`) and an opaque `bgColor`
   * is automatically rendered translucent so the glass shows through — no
   * manual `bgColor="transparent"` needed. Pass an object to fine-tune the
   * surface's size and shape (see `GlassEffectConfig`).
   */
  glassEffectEnabled?: boolean | GlassEffectConfig;
  /**
   * Variant of the Liquid Glass material to use. Defaults to `'regular'`.
   * Ignored when `glassEffectEnabled` is an object with an explicit `style`.
   */
  glassEffectStyle?: GlassEffectStyle;
  /**
   * Animation type for tab transitions. Defaults to `'fade'`. Set to `'none'`
   * to disable animations.
   */
  animation?: 'fade' | 'shift' | 'none';
  /** Duration of the tab transition animation in milliseconds. Defaults to `250`.
   * Only applies when `animation` is not `'none'`.
   */
  animationDuration?: number;
  /**
   * Animated tab indicator config. When provided, a smooth animated indicator
   * slides to the active tab. Pass `true` for defaults or an object to customize.
   */
  animatedIndicator?:
    | boolean
    | {
        color?: string;
        height?: number;
        borderRadius?: number;
        bottomOffset?: number;
      };
  /**
   * Renders an Apple Liquid Glass "pill" (iOS 26+) behind the active tab
   * that slides from tab to tab as the user navigates, similar to the
   * selection effect in iOS 26 and WhatsApp's glass tab bar. Pass `true`
   * for defaults or an object to customize the pill.
   *
   * The native material requires the optional peer dependency
   * `expo-glass-effect` and iOS 26+. On unsupported platforms the pill falls
   * back to a translucent `View` (see `fallbackColor`), so the effect
   * degrades gracefully. This prop is independent of `glassEffectEnabled`,
   * which applies the glass material to the whole bar background.
   */
  glassTabEffect?: boolean | GlassTabEffectConfig;
  /**
   * Rendering implementation forwarded to `@react-navigation/bottom-tabs`.
   *
   * React Navigation 8 renders *native* bottom tabs by default, which would
   * bypass this library's custom SVG curved `tabBar`. We therefore default to
   * `'custom'` (the JavaScript-based implementation) so the curved bar renders
   * identically on v7 and v8. The `implementation` prop does not exist in
   * React Navigation 7 and is harmlessly ignored there. Override with
   * `'native'` only if you intend to bypass the curved bar.
   */
  implementation?: 'custom' | 'native';
  // React Navigation Tab.Navigator pass-through props
  children?: React.ReactNode;
  /** @deprecated Removed in React Navigation 8; only honored on v7. */
  id?: string;
  screenOptions?:
    | BottomTabNavigationOptions
    | ((props: {
        route: RouteProp<ParamListBase>;
        navigation: BottomTabNavigationProp<ParamListBase>;
      }) => BottomTabNavigationOptions);
  backBehavior?: 'firstRoute' | 'initialRoute' | 'order' | 'history' | 'none';
}
