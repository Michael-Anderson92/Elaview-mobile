import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { BrowseStackParamList } from '../../navigation/types';

// Import your screens
import MapScreen from './MapScreen';
import PlaceholderScreen from '../common/PlaceholderScreen';

const Stack = createStackNavigator<BrowseStackParamList>();

export default function BrowseStack() {
  return (
    <Stack.Navigator
      id={undefined}
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen 
        name="BrowseHome" 
        component={MapScreen}
      />
      
      {/* PropertyDetails is handled by RootNavigator as a modal */}
      {/* Do NOT include PropertyDetails here to avoid conflicts */}
    </Stack.Navigator>
  );
}