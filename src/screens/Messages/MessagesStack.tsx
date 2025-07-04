import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { MessagesStackParamList } from '../../navigation/types';

// Import your screens
import MessagesScreen from './MessagesScreen';
import BookingDetailsModal from './BookingDetailsModal';
import InvoiceModal from './InvoiceModal';

const Stack = createStackNavigator<MessagesStackParamList>();

export default function MessagesStack() {
  return (
    <Stack.Navigator
      id={undefined}
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen 
        name="MessagesList" 
        component={MessagesScreen}
      />
      
      {/* Modal screens can be defined here if needed for navigation,
          but the modals are handled within MessagesScreen itself */}
    </Stack.Navigator>
  );
}