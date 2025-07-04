// File: src/navigation/RootNavigator.tsx
// Main navigation container with stack and tab navigators

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';

import { RootStackParamList } from './types';
import TabNavigator from './TabNavigator';
import { ElaviewColors } from '../constants/design';

// Import additional screens (these will be placeholders for now)
import PlaceholderScreen from '../screens/common/PlaceholderScreen';

// Import actual screens
import HelpScreen from '../screens/Help/HelpScreen';
import BookingManagementScreen from '../screens/BookingManagement/BookingManagementScreen';
import InvoicesScreen from '../screens/Invoices/InvoicesScreen';

// Create proper component references to avoid inline functions
const PropertyDetailsScreen = () => <PlaceholderScreen title="Property Details" icon="map" />;
const CampaignCreateScreen = () => <PlaceholderScreen title="Create Campaign" icon="volume-up" />;
const AreaSelectionScreen = () => <PlaceholderScreen title="Area Selection" icon="map" />;
const BookingScreen = () => <PlaceholderScreen title="Booking" icon="timer" />;
const SettingsScreen = () => <PlaceholderScreen title="Settings" icon="settings" />;
const NotificationsScreen = () => <PlaceholderScreen title="Notifications" icon="volume-up" />;
const AuthScreen = () => <PlaceholderScreen title="Authentication" icon="login" />;

const Stack = createStackNavigator<RootStackParamList>();

const linking = {
  prefixes: ['elaview://'],
};

export default function RootNavigator() {
  return (
    <NavigationContainer linking={linking}>
      <StatusBar style="dark" backgroundColor={ElaviewColors.background} />
      <Stack.Navigator
        id={undefined}
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          cardStyleInterpolator: ({ current, layouts }) => {
            return {
              cardStyle: {
                transform: [
                  {
                    translateX: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [layouts.screen.width, 0],
                    }),
                  },
                ],
              },
            };
          },
        }}
      >
        {/* Main app flow */}
        <Stack.Screen name="Main" component={TabNavigator} />
        
        {/* Modal screens */}
        <Stack.Screen
          name="PropertyDetails"
          component={PropertyDetailsScreen}
          options={{
            presentation: 'modal',
            gestureEnabled: true,
            cardStyleInterpolator: ({ current, layouts }) => {
              return {
                cardStyle: {
                  transform: [
                    {
                      translateY: current.progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [layouts.screen.height, 0],
                      }),
                    },
                  ],
                },
              };
            },
          }}
        />
        
        <Stack.Screen
          name="CampaignCreate"
          component={CampaignCreateScreen}
          options={{ presentation: 'modal' }}
        />
        
        <Stack.Screen
          name="AreaSelection"
          component={AreaSelectionScreen}
          options={{ presentation: 'modal' }}
        />
        
        <Stack.Screen
          name="Booking"
          component={BookingScreen}
          options={{ presentation: 'modal' }}
        />
        
        {/* Full screen modals */}
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ presentation: 'modal' }}
        />
        
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{ presentation: 'modal' }}
        />
        
        {/* Auth flow */}
        <Stack.Screen
          name="Auth"
          component={AuthScreen}
          options={{ presentation: 'modal' }}
        />
        
        {/* Help & Support */}
        <Stack.Screen
          name="Help"
          component={HelpScreen}
          options={{ presentation: 'modal' }}
        />
        
        {/* Business Management Screens */}
        <Stack.Screen
          name="BookingManagement"
          component={BookingManagementScreen}
          options={{ presentation: 'modal' }}
        />
        
        <Stack.Screen
          name="Invoices"
          component={InvoicesScreen}
          options={{ presentation: 'modal' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}