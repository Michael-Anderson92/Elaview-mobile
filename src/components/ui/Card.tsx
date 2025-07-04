import React from 'react';
import { TouchableOpacity, View, StyleSheet, ViewStyle } from 'react-native';
import { ElaviewTheme } from '../../theme';

interface CardProps {
  children: React.ReactNode;
  padding?: keyof typeof ElaviewTheme.spacing;
  margin?: keyof typeof ElaviewTheme.spacing;
  backgroundColor?: string;
  shadowLevel?: keyof typeof ElaviewTheme.shadows;
  borderRadius?: keyof typeof ElaviewTheme.borderRadius;
  onPress?: () => void;
  style?: ViewStyle;
}

export const Card: React.FC<CardProps> = ({
  children,
  padding = 'md',
  margin = 'sm',
  backgroundColor = ElaviewTheme.colors.background,
  shadowLevel = 'md',
  borderRadius = 'lg',
  onPress,
  style,
}) => {
  const cardStyle = [
    styles.card,
    {
      padding: ElaviewTheme.spacing[padding],
      margin: ElaviewTheme.spacing[margin],
      backgroundColor,
      borderRadius: ElaviewTheme.borderRadius[borderRadius],
      ...ElaviewTheme.shadows[shadowLevel],
    },
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        style={cardStyle}
        onPress={onPress}
        activeOpacity={0.8}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={cardStyle}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    // Base card styles
    flexDirection: 'column',
    justifyContent: 'flex-start',
    alignItems: 'stretch',
  },
});