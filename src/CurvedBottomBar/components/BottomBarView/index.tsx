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
import { scale } from 'react-native-size-scaling';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useDeviceOrientation } from '../../../useDeviceOrientation';
import { getPathDown } from '../../utils/pathDown';
import { getPathUp } from '../../utils/pathUp';
import { CurvedViewComponent } from '../CurvedView/curvedView';
import GlassBackground from '../GlassBackground';
import type { ICurvedBottomBarRef, NavigatorBottomBarProps } from './model';
import { styles } from './styles';
const { width: maxW } = Dimensions.get('window');

const Tab = createBottomTabNavigator();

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
    enableGlassEffect = false,
    glassEffectStyle = 'regular',
    animation = 'fade',
    animationDuration = 250,
    animatedIndicator,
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

  const [itemLeft, setItemLeft] = useState<any[]>([]);
  const [itemRight, setItemRight] = useState<any[]>([]);
  const [maxWidth, setMaxWidth] = useState<number>(width || maxW);
  const [isShow, setIsShow] = useState(true);
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const tabPositionsRef = useRef<Record<number, { x: number; width: number }>>(
    {}
  );
  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(60);
  const children = props?.children as any[];
  const orientation = useDeviceOrientation();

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
    (arr: any[], focusedTab: string, navigation: any, startIndex: number) => {
      return (
        <View style={[styles.rowLeft, { height: scale(getTabbarHeight) }]}>
          {arr.map((item: any, idx) => {
            const routeName: string = item?.props?.name;
            const tabIndex = startIndex + idx;

            const handleTabLayout = (event: any) => {
              const { x, width } = event.nativeEvent.layout;
              tabPositionsRef.current[tabIndex] = { x, width };
            };

            if (tabBar === undefined) {
              return (
                <View
                  style={styles.flex1}
                  key={routeName}
                  onLayout={handleTabLayout}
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
              <View
                style={styles.flex1}
                key={routeName}
                onLayout={handleTabLayout}
              >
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
    [getTabbarHeight, tabBar]
  );

  const renderPosition = useCallback(
    (props: any) => {
      const { state, navigation } = props;
      const focusedTab = state?.routes[state.index].name;
      const currentIndex = state?.index ?? 0;

      // Update active tab index for indicator
      if (currentIndex !== activeTabIndex) {
        setActiveTabIndex(currentIndex);
        // Animate indicator to new position
        const pos = tabPositionsRef.current[currentIndex];
        if (pos) {
          indicatorX.value = withSpring(pos.x, {
            damping: 18,
            stiffness: 180,
            mass: 0.6,
          });
          indicatorW.value = withSpring(pos.width, {
            damping: 18,
            stiffness: 180,
            mass: 0.6,
          });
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
              0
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
              0
            )}
            <View style={{ marginRight: scale(getCircleWidth) / 2 }}>
              {_renderButtonCenter(focusedTab, navigation.navigate)}
            </View>
          </>
        );
      }

      return (
        <>
          {_renderTabIcon(itemLeft, focusedTab, navigation, 0)}
          {_renderButtonCenter(focusedTab, navigation.navigate)}
          {_renderTabIcon(
            itemRight,
            focusedTab,
            navigation,
            itemLeft.length + 1
          )}
        </>
      );
    },
    [
      _renderButtonCenter,
      _renderTabIcon,
      circlePosition,
      getCircleWidth,
      itemLeft,
      itemRight,
      activeTabIndex,
      indicatorX,
      indicatorW,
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
          {renderPosition(props)}
          {animatedIndicator && (
            <View
              style={[
                styles.indicatorContainer,
                { bottom: indicatorBottomOffset },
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
                  },
                  useAnimatedStyle(() => ({
                    transform: [{ translateX: indicatorX.value }],
                    width: indicatorW.value,
                  })),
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
      type,
      animatedIndicator,
      indicatorColor,
      indicatorHeight,
      indicatorBorderRadius,
      indicatorBottomOffset,
      indicatorX,
      indicatorW,
    ]
  );

  const MyTabBar = useCallback(
    (props: any) => {
      if (!isShow) {
        return null;
      }

      return (
        <View style={[styles.container, style]}>
          <GlassBackground
            enabled={enableGlassEffect}
            glassEffectStyle={glassEffectStyle}
            style={StyleSheet.absoluteFill}
          />
          <CurvedViewComponent
            style={shadowStyle}
            width={maxWidth}
            height={scale(getTabbarHeight) + (type === 'DOWN' ? 0 : scale(30))}
            bgColor={bgColor}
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
      bgColor,
      d,
      enableGlassEffect,
      getTabbarHeight,
      glassEffectStyle,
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
