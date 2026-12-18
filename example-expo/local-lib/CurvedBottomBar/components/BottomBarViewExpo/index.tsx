/* eslint-disable @typescript-eslint/no-shadow */
import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
  type BottomTabNavigationProp,
} from '@react-navigation/bottom-tabs';
import type { ParamListBase, RouteProp } from '@react-navigation/native';
import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  I18nManager,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { scale } from 'react-native-size-scaling';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useDeviceOrientation } from '../../../useDeviceOrientation';
import { getPathDown } from '../../utils/pathDown';
import { getPathUp } from '../../utils/pathUp';
import { CurvedViewExpoComponent } from '../CurvedView/curvedViewExpo';
import GlassBackground, {
  applyGlassAlpha,
  isLiquidGlassAvailable,
} from '../GlassBackground';
import GlassTabPill from '../GlassTabPill';
import type { ICurvedBottomBarRef, NavigatorBottomBarProps } from './model';
import { styles } from './styles';
const { width: maxW } = Dimensions.get('window');

const Tab = createBottomTabNavigator();

const INDICATOR_SPRING_CONFIG = {
  damping: 18,
  stiffness: 180,
  mass: 0.6,
};

type TabPosition = { x: number; width: number };

type IndicatorAction =
  | { kind: 'hide' }
  | { kind: 'move'; position: TabPosition };

const IndicatorFlusher = ({
  trigger,
  flush,
}: {
  trigger: number;
  flush: () => void;
}) => {
  useLayoutEffect(() => {
    flush();
  }, [trigger, flush]);
  return null;
};

const BottomBarComponent = React.forwardRef<
  ICurvedBottomBarRef,
  NavigatorBottomBarProps
>((props, ref) => {
  const {
    type = 'DOWN',
    circlePosition = 'CENTER',
    style,
    width = undefined,
    height = 65,
    circleWidth = 50,
    bgColor = 'gray',
    initialRouteName,
    tabBar,
    renderCircle,
    borderTopLeftRight = false,
    shadowStyle,
    borderColor = 'gray',
    borderWidth = 0,
    glassEffectEnabled = false,
    glassEffectStyle = 'regular',
    animation = 'fade',
    animationDuration = 250,
    animatedIndicator,
    glassTabEffect,
  } = props;

  // Animated indicator config
  const indicatorConfig = animatedIndicator
    ? typeof animatedIndicator === 'object'
      ? animatedIndicator
      : {}
    : null;

  const indicatorColor = indicatorConfig?.color ?? '#FF6B6B';
  const indicatorHeight = indicatorConfig?.height ?? 3;
  const indicatorBorderRadius = indicatorConfig?.borderRadius ?? 2;
  const indicatorBottomOffset = indicatorConfig?.bottomOffset ?? 4;

  // Liquid Glass pill config (behind the active tab)
  const glassPillConfig = glassTabEffect
    ? typeof glassTabEffect === 'object'
      ? glassTabEffect
      : {}
    : null;

  const glassPillEnabled = glassPillConfig !== null;
  const glassPillStyle = glassPillConfig?.style ?? 'regular';
  const glassPillHeight = glassPillConfig?.height ?? 36;
  const glassPillBorderRadius =
    glassPillConfig?.borderRadius ?? glassPillHeight / 2;
  const glassPillFallbackColor =
    glassPillConfig?.fallbackColor ?? 'rgba(120,120,128,0.2)';

  // Liquid Glass bar background config (whole-bar glass surface)
  const glassEffectConfig = glassEffectEnabled
    ? typeof glassEffectEnabled === 'object'
      ? glassEffectEnabled
      : {}
    : null;
  const glassEffectRequested = glassEffectConfig !== null;
  const glassBackgroundActive =
    glassEffectRequested && isLiquidGlassAvailable();
  const glassEffectVariant = glassEffectConfig?.style ?? glassEffectStyle;
  const glassInset = glassEffectConfig?.inset ?? 0;
  const glassHeightOverride = glassEffectConfig?.height;
  const glassBorderRadiusOverride = glassEffectConfig?.borderRadius;

  // An opaque `bgColor` fill would sit on top of the Liquid Glass surface and
  // hide it. When the material is active, force the fill translucent so users
  // do not need to pass `bgColor="transparent"` manually.
  const effectiveBgColor = glassBackgroundActive
    ? applyGlassAlpha(bgColor)
    : bgColor;

  const [itemLeft, setItemLeft] = useState<any[]>([]);
  const [itemRight, setItemRight] = useState<any[]>([]);
  const [maxWidth, setMaxWidth] = useState<number>(width || maxW);
  const [isShow, setIsShow] = useState(true);
  const children = props?.children as any[];
  const orientation = useDeviceOrientation();

  // --- Active-tab indicator / glass pill state ------------------------------
  // The active nav index and the last index we animated to are tracked in
  // refs (not state) so updating them from the tab bar's render callback
  // never triggers setState-during-render.
  const activeNavIndexRef = useRef<number>(-1);
  const lastAnimatedIndexRef = useRef<number>(-1);

  // Absolute (bar-relative) tab positions, keyed by navigation index.
  const tabPositionsRef = useRef<Record<number, TabPosition>>({});
  // Row x-offset within the bar, keyed by row key ('left' | 'right' | 'merged').
  const rowOffsetsRef = useRef<Record<string, number>>({});
  // Row-relative tab layouts, keyed by row key -> route name.
  const tabLocalLayoutsRef = useRef<
    Record<string, Record<string, TabPosition>>
  >({});
  const pendingIndicatorActionRef = useRef<IndicatorAction | null>(null);

  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(60);
  // Starts hidden; revealed once the pill/indicator has snapped to the
  // active tab (also fades out when the circle button is the active tab).
  const indicatorOpacity = useSharedValue(0);

  // Route name -> navigation index, built from children order (which is the
  // order Tab.Screen entries — and therefore state.routes — are created in).
  // Using names instead of synthetic row indices keeps indicator positions
  // correct for every circlePosition arrangement.
  const nameToNavIndex = useMemo(() => {
    const map: Record<string, number> = {};
    children?.forEach((child: any, index: number) => {
      const name = child?.props?.name;
      if (typeof name === 'string') {
        map[name] = index;
      }
    });
    return map;
  }, [children]);

  const circleTabName = useMemo(
    () =>
      children?.filter(
        (e: any) =>
          e?.props?.position === 'CIRCLE' || e?.props?.position === 'CENTER'
      )[0]?.props?.name,
    [children]
  );

  // Hoisted (rather than inline in render callbacks) so hook order stays
  // stable regardless of which features are enabled.
  const indicatorAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: indicatorW.value,
    opacity: indicatorOpacity.value,
  }));

  useImperativeHandle(ref, () => {
    return { setVisible };
  });

  const setVisible = (visible: boolean) => {
    setIsShow(visible);
  };

  useEffect(() => {
    const { width: w } = Dimensions.get('window');
    if (!width) {
      setMaxWidth(w);
    }
  }, [orientation, width]);

  const snapIndicatorTo = useCallback(
    (position: TabPosition) => {
      indicatorX.value = position.x;
      indicatorW.value = position.width;
      indicatorOpacity.value = 1;
    },
    [indicatorX, indicatorW, indicatorOpacity]
  );

  const animateIndicatorTo = useCallback(
    (position: TabPosition) => {
      indicatorX.value = withSpring(position.x, INDICATOR_SPRING_CONFIG);
      indicatorW.value = withSpring(position.width, INDICATOR_SPRING_CONFIG);
      indicatorOpacity.value = withTiming(1, { duration: 150 });
    },
    [indicatorX, indicatorW, indicatorOpacity]
  );

  const hideIndicator = useCallback(() => {
    indicatorOpacity.value = withTiming(0, { duration: 150 });
  }, [indicatorOpacity]);

  const flushPendingIndicator = useCallback(() => {
    const action = pendingIndicatorActionRef.current;
    if (!action) {
      return;
    }
    pendingIndicatorActionRef.current = null;
    if (action.kind === 'hide') {
      hideIndicator();
    } else {
      animateIndicatorTo(action.position);
    }
  }, [animateIndicatorTo, hideIndicator]);

  const applyTabPosition = useCallback(
    (navIndex: number | undefined, position: TabPosition) => {
      if (navIndex === undefined) {
        return;
      }
      tabPositionsRef.current[navIndex] = position;
      // Snap (no spring) when this tab is the active one — e.g. on first
      // mount or after a row re-layout, so the pill doesn't fly in from x=0.
      if (activeNavIndexRef.current === navIndex) {
        snapIndicatorTo(position);
      }
    },
    [snapIndicatorTo]
  );

  const handleRowLayout = useCallback(
    (rowKey: string) => (event: any) => {
      // Rows are 'left'/'right' in CENTER circle mode and 'merged' when the
      // rows are joined in LEFT/RIGHT circle mode. Tab onLayout x is
      // row-relative, so the row's own offset must be added to get the
      // bar-relative position (fixes misplaced indicator for right-row tabs).
      const { x } = event.nativeEvent.layout;
      rowOffsetsRef.current[rowKey] = x;
      const rowTabs = tabLocalLayoutsRef.current[rowKey];
      if (!rowTabs) {
        return;
      }
      Object.keys(rowTabs).forEach((routeName) => {
        const local = rowTabs[routeName];
        if (local) {
          applyTabPosition(nameToNavIndex[routeName], {
            x: x + local.x,
            width: local.width,
          });
        }
      });
    },
    [applyTabPosition, nameToNavIndex]
  );

  const handleTabLayout = useCallback(
    (rowKey: string, routeName: string) => (event: any) => {
      const { x, width } = event.nativeEvent.layout;
      const rowTabs = (tabLocalLayoutsRef.current[rowKey] ??= {});
      rowTabs[routeName] = { x, width };
      const rowX = rowOffsetsRef.current[rowKey];
      if (rowX !== undefined) {
        applyTabPosition(nameToNavIndex[routeName], {
          x: rowX + x,
          width,
        });
      }
    },
    [applyTabPosition, nameToNavIndex]
  );

  const _renderButtonCenter = useCallback(
    (focusedTab: string, navigate: any) => {
      const getTab = children.filter(
        (e: any) =>
          e?.props?.position === 'CIRCLE' || e?.props?.position === 'CENTER'
      )[0]?.props?.name;

      return renderCircle({
        routeName: getTab,
        selectedTab: focusedTab,
        navigate: (selectTab: string, params?: Record<string, unknown>) => {
          if (selectTab) {
            navigate(selectTab, params, { merge: true });
          }
        },
      });
    },
    [children, renderCircle]
  );

  useEffect(() => {
    const arrLeft: any = children.filter(
      (item) => item?.props?.position === 'LEFT'
    );
    const arrRight: any = children.filter(
      (item) => item?.props?.position === 'RIGHT'
    );

    setItemLeft(arrLeft);
    setItemRight(arrRight);
  }, [children, initialRouteName]);

  const getCircleWidth = useMemo(() => {
    return circleWidth < 50 ? 50 : circleWidth > 60 ? 60 : circleWidth;
  }, [circleWidth]);

  const getTabbarHeight = useMemo(() => {
    return height < 50 ? 50 : height > 90 ? 90 : height;
  }, [height]);

  const d = useMemo(() => {
    return type === 'DOWN'
      ? getPathDown(
          maxWidth,
          getTabbarHeight,
          getCircleWidth,
          borderTopLeftRight,
          !I18nManager.isRTL
            ? circlePosition
            : circlePosition === 'LEFT'
            ? 'RIGHT'
            : circlePosition === 'RIGHT'
            ? 'LEFT'
            : 'CENTER'
        )
      : getPathUp(
          maxWidth,
          getTabbarHeight + 30,
          getCircleWidth,
          borderTopLeftRight,
          !I18nManager.isRTL
            ? circlePosition
            : circlePosition === 'LEFT'
            ? 'RIGHT'
            : circlePosition === 'RIGHT'
            ? 'LEFT'
            : 'CENTER'
        );
  }, [
    borderTopLeftRight,
    circlePosition,
    getCircleWidth,
    getTabbarHeight,
    maxWidth,
    type,
  ]);

  const renderItem = ({ color, routeName, navigate }: any) => {
    return (
      <TouchableOpacity
        key={routeName}
        style={styles.itemTab}
        onPress={() => navigate(routeName)}
      >
        <Text style={{ color: color }}>{routeName}</Text>
      </TouchableOpacity>
    );
  };

  const _renderTabIcon = useCallback(
    (arr: any[], focusedTab: string, navigation: any, rowKey: string) => {
      return (
        <View
          style={[styles.rowLeft, { height: scale(getTabbarHeight) }]}
          onLayout={handleRowLayout(rowKey)}
        >
          {arr.map((item: any) => {
            const routeName: string = item?.props?.name;
            const onTabLayout = handleTabLayout(rowKey, routeName);

            if (tabBar === undefined) {
              return (
                <View
                  style={styles.flex1}
                  key={routeName}
                  onLayout={onTabLayout}
                >
                  {renderItem({
                    routeName,
                    color: focusedTab === routeName ? 'blue' : 'gray',
                    navigate: navigation.navigate,
                  })}
                </View>
              );
            }

            return (
              <View style={styles.flex1} key={routeName} onLayout={onTabLayout}>
                {tabBar({
                  routeName,
                  selectedTab: focusedTab,
                  navigate: (
                    selectTab: string,
                    params?: Record<string, unknown>
                  ) => {
                    if (selectTab !== focusedTab) {
                      navigation.navigate(selectTab, params, { merge: true });
                    }
                  },
                })}
              </View>
            );
          })}
        </View>
      );
    },
    [getTabbarHeight, handleRowLayout, handleTabLayout, tabBar]
  );

  const renderPosition = useCallback(
    (props: any) => {
      const { state, navigation } = props;
      const focusedTab = state?.routes[state.index]?.name;
      const currentNavIndex = state?.index ?? 0;
      activeNavIndexRef.current = currentNavIndex;

      if (
        lastAnimatedIndexRef.current !== currentNavIndex &&
        (animatedIndicator || glassPillEnabled)
      ) {
        lastAnimatedIndexRef.current = currentNavIndex;
        if (focusedTab === circleTabName) {
          // The circle button is the active tab — there is no side tab to
          // highlight, so fade the indicator / glass pill out.
          pendingIndicatorActionRef.current = { kind: 'hide' };
        } else {
          const position = tabPositionsRef.current[currentNavIndex];
          if (position) {
            pendingIndicatorActionRef.current = {
              kind: 'move',
              position,
            };
          }
          // Otherwise the tab hasn't been measured yet; its onLayout handler
          // will snap the indicator into place.
        }
      }

      if (circlePosition === 'LEFT') {
        return (
          <>
            <View style={{ marginLeft: scale(getCircleWidth) / 2 }}>
              {_renderButtonCenter(focusedTab, navigation.navigate)}
            </View>
            {_renderTabIcon(
              [...itemLeft, ...itemRight],
              focusedTab,
              navigation,
              'merged'
            )}
          </>
        );
      }

      if (circlePosition === 'RIGHT') {
        return (
          <>
            {_renderTabIcon(
              [...itemLeft, ...itemRight],
              focusedTab,
              navigation,
              'merged'
            )}
            <View style={{ marginRight: scale(getCircleWidth) / 2 }}>
              {_renderButtonCenter(focusedTab, navigation.navigate)}
            </View>
          </>
        );
      }

      return (
        <>
          {_renderTabIcon(itemLeft, focusedTab, navigation, 'left')}
          {_renderButtonCenter(focusedTab, navigation.navigate)}
          {_renderTabIcon(itemRight, focusedTab, navigation, 'right')}
        </>
      );
    },
    [
      _renderButtonCenter,
      _renderTabIcon,
      animatedIndicator,
      circlePosition,
      circleTabName,
      getCircleWidth,
      glassPillEnabled,
      itemLeft,
      itemRight,
    ]
  );

  const _renderTabContainer = useCallback(
    (props: any) => {
      return (
        <View
          style={[
            styles.main,
            { width: maxWidth },
            type === 'UP' && styles.top30,
          ]}
        >
          {glassPillEnabled && (
            // Rendered before the tab buttons so the pill sits behind them.
            // The container is clamped to the tab-row height (not `main`'s
            // full height, which the overflowing circle button can inflate)
            // so the pill stays centered behind the icon + label.
            <View
              style={[
                styles.glassPillContainer,
                { height: scale(getTabbarHeight) },
              ]}
              pointerEvents="none"
            >
              <Animated.View
                style={[styles.glassPillTrack, indicatorAnimatedStyle]}
              >
                <GlassTabPill
                  glassEffectStyle={glassPillStyle}
                  height={glassPillHeight}
                  borderRadius={glassPillBorderRadius}
                  fallbackColor={glassPillFallbackColor}
                />
              </Animated.View>
            </View>
          )}
          {renderPosition(props)}
          <IndicatorFlusher
            trigger={props.state?.index ?? 0}
            flush={flushPendingIndicator}
          />
          {animatedIndicator && (
            <View
              style={[
                styles.indicatorContainer,
                { height: scale(getTabbarHeight) },
              ]}
              pointerEvents="none"
            >
              <Animated.View
                style={[
                  styles.indicator,
                  {
                    backgroundColor: indicatorColor,
                    height: indicatorHeight,
                    borderRadius: indicatorBorderRadius,
                    bottom: indicatorBottomOffset,
                  },
                  indicatorAnimatedStyle,
                ]}
              />
            </View>
          )}
        </View>
      );
    },
    [
      maxWidth,
      renderPosition,
      flushPendingIndicator,
      type,
      getTabbarHeight,
      glassPillEnabled,
      glassPillStyle,
      glassPillHeight,
      glassPillBorderRadius,
      glassPillFallbackColor,
      indicatorAnimatedStyle,
      animatedIndicator,
      indicatorBottomOffset,
      indicatorColor,
      indicatorHeight,
      indicatorBorderRadius,
    ]
  );

  const MyTabBar = useCallback(
    (props: any) => {
      if (!isShow) {
        return null;
      }

      // Auto-fit the glass surface to the curved bar: it fills the bar bounds
      // with top corners following `borderTopLeftRight`. For `type === 'UP'`
      // the top 30px of the container is the notch hump, so the surface is
      // anchored below the shoulders by default.
      const glassBackgroundStyle: StyleProp<ViewStyle> = glassEffectRequested
        ? {
            position: 'absolute',
            bottom: scale(glassInset),
            left: scale(glassInset),
            right: scale(glassInset),
            ...(glassHeightOverride != null
              ? { height: scale(glassHeightOverride) }
              : {
                  top: (type === 'UP' ? scale(30) : 0) + scale(glassInset),
                }),
            borderTopLeftRadius: scale(
              glassBorderRadiusOverride ?? (borderTopLeftRight ? 20 : 0)
            ),
            borderTopRightRadius: scale(
              glassBorderRadiusOverride ?? (borderTopLeftRight ? 20 : 0)
            ),
          }
        : StyleSheet.absoluteFill;

      return (
        <View style={[styles.container, style]}>
          <GlassBackground
            enabled={glassEffectRequested}
            glassEffectStyle={glassEffectVariant}
            style={glassBackgroundStyle}
          />
          <CurvedViewExpoComponent
            style={shadowStyle}
            width={maxWidth}
            height={scale(getTabbarHeight) + (type === 'DOWN' ? 0 : scale(30))}
            bgColor={effectiveBgColor}
            path={d}
            borderColor={borderColor}
            borderWidth={borderWidth}
          />
          {_renderTabContainer(props)}
        </View>
      );
    },
    [
      _renderTabContainer,
      effectiveBgColor,
      glassBorderRadiusOverride,
      glassEffectRequested,
      glassEffectVariant,
      glassHeightOverride,
      glassInset,
      borderTopLeftRight,
      d,
      getTabbarHeight,
      isShow,
      maxWidth,
      shadowStyle,
      style,
      type,
      borderColor,
      borderWidth,
    ]
  );

  const main = useMemo(() => {
    // React Navigation 8 defaults to native bottom tabs, which would bypass
    // our custom curved SVG tab bar. Forcing the JavaScript-based ('custom')
    // implementation keeps rendering identical to v7. The prop is unknown to
    // (and ignored by) React Navigation 7, so this is safe on both versions.

    // Build screenOptions: if the user passed a function, wrap it so we can
    // inject defaults. If it's a plain object (or undefined), merge directly.
    const animatedOptions = {
      animation: animation === 'none' ? undefined : animation,
      animationDuration: animation === 'none' ? undefined : animationDuration,
    };

    let screenOptions:
      | BottomTabNavigationOptions
      | ((props: {
          route: RouteProp<ParamListBase>;
          navigation: BottomTabNavigationProp<ParamListBase>;
        }) => BottomTabNavigationOptions)
      | undefined;

    if (typeof props.screenOptions === 'function') {
      const userScreenOptions = props.screenOptions;
      screenOptions = (props) => ({
        ...userScreenOptions(props),
        ...animatedOptions,
      });
    } else {
      screenOptions = props.screenOptions
        ? { ...props.screenOptions, ...animatedOptions }
        : animatedOptions;
    }

    const navigatorProps = {
      ...props,
      implementation: props.implementation ?? 'custom',
      screenOptions,
    };

    return (
      <Tab.Navigator {...navigatorProps} tabBar={MyTabBar}>
        {children?.map((e: any) => {
          const Component = e?.props?.component;

          return (
            <Tab.Screen
              options={e?.props?.options}
              key={e?.props?.name}
              name={e?.props?.name}
            >
              {(props) => <Component {...props} />}
            </Tab.Screen>
          );
        })}
      </Tab.Navigator>
    );
  }, [MyTabBar, children, props, animation, animationDuration]);

  return main;
});

export default BottomBarComponent;
