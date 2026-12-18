import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, LayoutChangeEvent } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

export interface AnimatedIndicatorConfig {
  color?: string;
  height?: number;
  borderRadius?: number;
  bottomOffset?: number;
}

interface TabMeasurement {
  x: number;
  width: number;
}

interface AnimatedTabIndicatorProps {
  tabCount: number;
  activeIndex: number;
  tabBarWidth: number;
  config?: AnimatedIndicatorConfig;
  onMeasure?: (index: number, layout: { x: number; width: number }) => void;
  getLayout?: () => Record<number, TabMeasurement>;
}

const springConfig = {
  damping: 18,
  stiffness: 180,
  mass: 0.6,
};

export function AnimatedTabIndicator({
  tabCount,
  activeIndex,
  tabBarWidth,
  config,
  getLayout,
}: AnimatedTabIndicatorProps) {
  const {
    color = '#FF6B6B',
    height = 3,
    borderRadius = 2,
    bottomOffset = 4,
  } = config || {};

  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(tabBarWidth / tabCount);
  const positionsRef = useRef<Record<number, TabMeasurement>>({});

  // Update indicator position when active tab changes
  useEffect(() => {
    const positions = getLayout?.() ?? positionsRef.current;
    const pos = positions[activeIndex];

    if (pos) {
      indicatorX.value = withSpring(pos.x, springConfig);
      indicatorW.value = withSpring(pos.width, springConfig);
    } else {
      // Fallback: evenly distribute
      const tabWidth = tabBarWidth / tabCount;
      indicatorX.value = withSpring(activeIndex * tabWidth, springConfig);
      indicatorW.value = withSpring(tabWidth, springConfig);
    }
  }, [activeIndex, tabBarWidth, tabCount, getLayout, indicatorX, indicatorW]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: indicatorX.value }],
      width: indicatorW.value,
    };
  });

  return (
    <View
      style={[styles.container, { bottom: bottomOffset }]}
      pointerEvents="none"
    >
      <Animated.View
        style={[
          styles.indicator,
          {
            backgroundColor: color,
            height,
            borderRadius,
          },
          animatedStyle,
        ]}
      />
    </View>
  );
}

// Hook for tabs to register their position
export function useTabMeasurement(
  index: number,
  onMeasure?: (index: number, layout: TabMeasurement) => void
) {
  const positionsRef = useRef<Record<number, TabMeasurement>>({});

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      positionsRef.current[index] = { x, width };
      onMeasure?.(index, { x, width });
    },
    [index, onMeasure]
  );

  return { onLayout, positionsRef };
}

// Context to share tab positions between tabs and indicator
interface TabPositionContextValue {
  positions: Record<number, TabMeasurement>;
  activeIndex: number;
  updatePosition: (index: number, pos: TabMeasurement) => void;
}

const TabPositionContext = React.createContext<TabPositionContextValue | null>(
  null
);

export function TabPositionProvider({
  children,
  activeIndex,
}: {
  children: React.ReactNode;
  activeIndex: number;
}) {
  const [positions, setPositions] = useState<Record<number, TabMeasurement>>(
    {}
  );

  const updatePosition = useCallback((index: number, pos: TabMeasurement) => {
    setPositions((prev) => ({ ...prev, [index]: pos }));
  }, []);

  return (
    <TabPositionContext.Provider
      value={{ positions, activeIndex, updatePosition }}
    >
      {children}
    </TabPositionContext.Provider>
  );
}

export function useTabPositionContext() {
  const context = React.useContext(TabPositionContext);
  if (!context) {
    throw new Error(
      'useTabPositionContext must be used within TabPositionProvider'
    );
  }
  return context;
}

// Getter function to pass to AnimatedTabIndicator
export function useGetTabLayout(
  getPositions: () => Record<number, TabMeasurement>
) {
  return useCallback(getPositions, [getPositions]);
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 6,
    alignItems: 'center',
  },
  indicator: {
    position: 'absolute',
    left: 0,
  },
});
