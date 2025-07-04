import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ElaviewColors } from '../../constants/design';

export default function MapScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Map Screen</Text>
      <Text style={styles.subtext}>Coming soon...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: 8,
  },
  subtext: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
  },
});