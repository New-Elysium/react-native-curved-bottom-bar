import React from 'react';
import { CurvedBottomBarExpo } from '@psync/curved-bottom-bar';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';

type IconName = keyof typeof Ionicons.glyphMap;

const TAB_ICONS: Record<string, { icon: IconName; iconActive: IconName }> = {
  home: { icon: 'home-outline', iconActive: 'home' },
  search: { icon: 'search-outline', iconActive: 'search' },
  notifications: { icon: 'notifications-outline', iconActive: 'notifications' },
  profile: { icon: 'person-outline', iconActive: 'person' },
};

function CenterButton({
  routeName,
  selectedTab,
  navigate,
}: {
  routeName: string;
  selectedTab: string;
  navigate: (name: string) => void;
}) {
  return (
    <TouchableOpacity
      style={styles.circleButton}
      onPress={() => navigate(routeName)}
    >
      <Ionicons
        name={selectedTab === routeName ? 'chatbubbles' : 'chatbubbles-outline'}
        size={26}
        color="white"
      />
    </TouchableOpacity>
  );
}

function HomeScreen() {
  return (
    <View style={[styles.screen, styles.screenHome]}>
      <Ionicons name="home" size={64} color="#FF6B6B" />
      <Text style={styles.screenTitle}>Home</Text>
      <Text style={styles.screenSubtitle}>
        Liquid Glass pill follows the active tab (iOS 26+)
      </Text>
    </View>
  );
}

function SearchScreen() {
  return (
    <View style={[styles.screen, styles.screenSearch]}>
      <Ionicons name="search" size={64} color="#4ECDC4" />
      <Text style={styles.screenTitle}>Search</Text>
      <Text style={styles.screenSubtitle}>
        Glass pill slides behind the selected tab
      </Text>
    </View>
  );
}

function NotificationsScreen() {
  return (
    <View style={[styles.screen, styles.screenNotifications]}>
      <Ionicons name="notifications" size={64} color="#9B59B6" />
      <Text style={styles.screenTitle}>Notifications</Text>
      <Text style={styles.screenSubtitle}>
        Native Liquid Glass material on iOS 26+
      </Text>
    </View>
  );
}

function ProfileScreen() {
  return (
    <View style={[styles.screen, styles.screenProfile]}>
      <Ionicons name="person" size={64} color="#E91E63" />
      <Text style={styles.screenTitle}>Profile</Text>
      <Text style={styles.screenSubtitle}>
        Falls back to a translucent pill elsewhere
      </Text>
    </View>
  );
}

function EmptyScreen() {
  return null;
}

export default function RootLayout() {
  return (
    <View style={styles.container}>
      <NavigationContainer>
        <CurvedBottomBarExpo.Navigator
          type="DOWN"
          circlePosition="CENTER"
          height={60}
          circleWidth={55}
          bgColor="white"
          borderTopLeftRight
          shadowStyle={styles.shadow}
          initialRouteName="home"
          animation="fade"
          animationDuration={300}
          glassEffectEnabled
          glassTabEffect={{ height: 40 }}
          renderCircle={(props) => <CenterButton {...props} />}
          // eslint-disable-next-line react/no-unstable-nested-components
          tabBar={({ routeName, selectedTab, navigate }) => {
            const icons = TAB_ICONS[routeName] ?? TAB_ICONS.home;
            const isActive = selectedTab === routeName;

            return (
              <TouchableOpacity
                style={styles.tabBar}
                onPress={() => navigate(routeName)}
                activeOpacity={0.7}
              >
                <View style={styles.tabIconContainer}>
                  <Ionicons
                    name={isActive ? icons.iconActive : icons.icon}
                    size={24}
                    color={isActive ? '#FF6B6B' : '#8E8E93'}
                  />
                  <Text
                    style={[styles.tabLabel, isActive && styles.tabLabelActive]}
                  >
                    {routeName.charAt(0).toUpperCase() + routeName.slice(1)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        >
          <CurvedBottomBarExpo.Screen
            name="home"
            component={HomeScreen}
            position="LEFT"
          />
          <CurvedBottomBarExpo.Screen
            name="search"
            component={SearchScreen}
            position="LEFT"
          />
          <CurvedBottomBarExpo.Screen
            name="center"
            component={EmptyScreen}
            position="CIRCLE"
          />
          <CurvedBottomBarExpo.Screen
            name="notifications"
            component={NotificationsScreen}
            position="RIGHT"
          />
          <CurvedBottomBarExpo.Screen
            name="profile"
            component={ProfileScreen}
            position="RIGHT"
          />
        </CurvedBottomBarExpo.Navigator>
      </NavigationContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  screenHome: {
    backgroundColor: '#FFF9F0',
  },
  screenSearch: {
    backgroundColor: '#F0F9FF',
  },
  screenNotifications: {
    backgroundColor: '#F5F0FF',
  },
  screenProfile: {
    backgroundColor: '#FFF0F5',
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
    marginTop: 16,
  },
  screenSubtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  circleButton: {
    width: 55,
    height: 55,
    borderRadius: 27.5,
    backgroundColor: '#FF6B6B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 50,
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  tabBar: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    color: '#8E8E93',
    marginTop: 2,
    fontWeight: '500',
  },
  tabLabelActive: {
    color: '#FF6B6B',
    fontWeight: '700',
  },
});
