import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ElaviewColors } from '../../constants/design';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  style?: ViewStyle;
}

export const ElaviewButton: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  style,
}) => {
  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: size === 'sm' ? 12 : size === 'lg' ? 20 : 16,
      paddingVertical: size === 'sm' ? 8 : size === 'lg' ? 16 : 12,
      paddingHorizontal: size === 'sm' ? 12 : size === 'lg' ? 24 : 16,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: disabled ? 0.6 : 1,
    };

    if (variant === 'secondary') {
      return { 
        ...baseStyle, 
        backgroundColor: 'rgba(255, 255, 255, 0.9)', 
        borderWidth: 1, 
        borderColor: ElaviewColors.border 
      };
    } else if (variant === 'outline') {
      return { 
        ...baseStyle, 
        backgroundColor: 'transparent', 
        borderWidth: 1, 
        borderColor: ElaviewColors.primary 
      };
    }
    
    return baseStyle;
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle: TextStyle = { 
      fontWeight: 'bold', 
      fontSize: size === 'sm' ? 14 : size === 'lg' ? 18 : 16 
    };
    
    if (variant === 'secondary') {
      return { ...baseStyle, color: ElaviewColors.text };
    } else if (variant === 'outline') {
      return { ...baseStyle, color: ElaviewColors.primary };
    }
    
    return { ...baseStyle, color: '#ffffff' };
  };

  if (variant === 'primary') {
    return (
      <Pressable 
        onPress={onPress} 
        disabled={disabled}
        style={[getButtonStyle(), style]}
      >
        <LinearGradient
          colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
          style={{ 
            ...StyleSheet.absoluteFillObject, 
            borderRadius: size === 'sm' ? 12 : size === 'lg' ? 20 : 16 
          }}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        <Text style={getTextStyle()}>{title}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable 
      onPress={onPress} 
      disabled={disabled}
      style={[getButtonStyle(), style]}
    >
      <Text style={getTextStyle()}>{title}</Text>
    </Pressable>
  );
};

export default ElaviewButton;