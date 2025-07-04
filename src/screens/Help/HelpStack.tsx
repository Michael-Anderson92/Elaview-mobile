// File: src/screens/Help/HelpStack.tsx
// Navigation stack for Help section screens

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { HelpStackParamList } from '../../navigation/types';

// Import your screens
import HelpScreen from './HelpScreen';
import PlaceholderScreen from '../common/PlaceholderScreen';

const Stack = createStackNavigator<HelpStackParamList>();

// Component references to avoid inline functions
const FAQScreen = () => <PlaceholderScreen title="FAQ & Support" icon="check-circle-outline" />;
const GettingStartedScreen = () => <PlaceholderScreen title="Getting Started Guide" icon="book-online" />;
const TipsScreen = () => <PlaceholderScreen title="Tips & Best Practices" icon="lightbulb-outline" />;
const AdvancedScreen = () => <PlaceholderScreen title="Advanced Features" icon="lock-outline" />;

export default function HelpStack() {
  return (
    <Stack.Navigator
      id={undefined}
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen 
        name="HelpHome" 
        component={HelpScreen}
      />
      <Stack.Screen 
        name="FAQ" 
        component={FAQScreen}
      />
      <Stack.Screen 
        name="GettingStarted" 
        component={GettingStartedScreen}
      />
      <Stack.Screen 
        name="Tips" 
        component={TipsScreen}
      />
      <Stack.Screen 
        name="Advanced" 
        component={AdvancedScreen}
      />
    </Stack.Navigator>
  );
}