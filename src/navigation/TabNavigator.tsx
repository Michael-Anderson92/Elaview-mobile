import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { Platform, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Import your design constants
import { ElaviewColors } from '../constants/design';

// Import stack navigators
import DashboardStack from '../screens/Dashboard/DashboardStack';
import BrowseStack from '../screens/Browse/BrowseStack';
import MessagesStack from '../screens/Messages/MessagesStack';
import ProfileStack from '../screens/Profile/ProfileStack';

// Import types
import { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

// Create a proper tab bar background component to avoid accessibility issues
const TabBarBackground = () => (
  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
    <BlurView
      intensity={100}
      style={{
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(229, 116, 188, 0.2)',
      }}
    />
  </View>
);

export default function TabNavigator() {
  return (
    <Tab.Navigator
      id={undefined}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          if (route.name === 'Dashboard') {
            iconName = focused ? 'analytics' : 'analytics-outline';
          } else if (route.name === 'Browse') {
            iconName = focused ? 'map' : 'map-outline';
          } else if (route.name === 'Messages') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          } else {
            iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: ElaviewColors.primary,
        tabBarInactiveTintColor: ElaviewColors.textSecondary,
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
          height: Platform.OS === 'ios' ? 90 : 70,
          paddingBottom: Platform.OS === 'ios' ? 30 : 10,
        },
        tabBarBackground: TabBarBackground,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 4,
        },
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardStack}
        options={{
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen 
        name="Browse" 
        component={BrowseStack}
        options={{
          tabBarLabel: 'Browse',
        }}
      />
      <Tab.Screen 
        name="Messages" 
        component={MessagesStack}
        options={{
          tabBarLabel: 'Messages',
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileStack}
        options={{
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
}