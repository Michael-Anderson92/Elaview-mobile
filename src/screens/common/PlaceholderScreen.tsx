import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { ElaviewTheme } from '../../theme';

interface PlaceholderScreenProps {
  title?: string;
  description?: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  icon?: keyof typeof MaterialIcons.glyphMap; // Alternative prop name for compatibility
  iconSize?: number;
}

const PlaceholderScreen: React.FC<PlaceholderScreenProps> = ({
  title = 'Coming Soon',
  description = 'This feature is currently under development.',
  iconName = 'construction',
  icon,
  iconSize = 80,
}) => {
  return (
    <View style={[styles.container, { backgroundColor: ElaviewTheme.colors.background }]}>
      <View style={styles.content}>
        <MaterialIcons
          name={icon || iconName}
          size={iconSize}
          color={ElaviewTheme.colors.textSecondary}
          style={styles.icon}
        />
        <Text style={[styles.title, { color: ElaviewTheme.colors.text }]}>
          {title}
        </Text>
        <Text style={[styles.description, { color: ElaviewTheme.colors.textSecondary }]}>
          {description}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    alignItems: 'center',
    maxWidth: 300,
  },
  icon: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default PlaceholderScreen;