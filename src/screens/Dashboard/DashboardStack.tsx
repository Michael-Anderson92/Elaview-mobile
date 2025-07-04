import { createStackNavigator } from '@react-navigation/stack';
import { DashboardStackParamList } from '../../navigation/types';
import DashboardScreen from './DashboardScreen';

const Stack = createStackNavigator<DashboardStackParamList>();

export default function DashboardStack() {
  return (
    <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardHome" component={DashboardScreen} />
    </Stack.Navigator>
  );
}