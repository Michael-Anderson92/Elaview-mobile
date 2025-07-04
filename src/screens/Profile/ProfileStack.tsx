import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ProfileStackParamList } from '../../navigation/types';

// Import your screens
import ProfileScreen from './ProfileScreen';
import PlaceholderScreen from '../common/PlaceholderScreen';

const Stack = createStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
  return (
    <Stack.Navigator
      id={undefined}
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen 
        name="ProfileHome" 
        component={ProfileScreen}
      />
      
      <Stack.Screen 
        name="EditProfile" 
        component={PlaceholderScreen}
      />
      
      <Stack.Screen 
        name="AccountSettings" 
        component={PlaceholderScreen}
      />
      
      <Stack.Screen 
        name="PaymentMethods" 
        component={PlaceholderScreen}
      />
      
      <Stack.Screen 
        name="NotificationSettings" 
        component={PlaceholderScreen}
      />
    </Stack.Navigator>
  );
}