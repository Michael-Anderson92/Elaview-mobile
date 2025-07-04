// File: src/components/AutoCompleteInput.tsx
// Mobile-optimized autocomplete input with LLM-powered suggestions

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  Dimensions,
  ActivityIndicator,
  Vibration,
  Animated,
  Keyboard,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';
import Core from '../integrations/Core';

interface Suggestion {
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  name?: string;
  industry?: string;
  category?: string;
  description?: string;
  type?: string;
}

interface AutoCompleteInputProps {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (suggestion: Suggestion) => void;
  type?: 'location' | 'company' | 'brand' | 'general';
  style?: any;
  disabled?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
}

const { width, height } = Dimensions.get('window');

export default function AutoCompleteInput({
  placeholder = 'Search...',
  value,
  onChange,
  onSelect,
  type = 'location',
  style,
  disabled = false,
  multiline = false,
  numberOfLines = 1,
}: AutoCompleteInputProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [inputFocused, setInputFocused] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(1));
  
  const inputRef = useRef<TextInput>(null);
  const debounceTimer = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (value && value.length > 2) {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
      debounceTimer.current = setTimeout(() => {
        fetchSuggestions(value);
      }, 300);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
      setModalVisible(false);
    }

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [value, type]);

  const fetchSuggestions = async (query: string) => {
    setIsLoading(true);
    try {
      let prompt = '';
      let responseSchema = {};

      switch (type) {
        case 'location':
          prompt = `Provide 5 location suggestions for: "${query}". Include full addresses, cities, and coordinates.`;
          responseSchema = {
            type: "object",
            properties: {
              suggestions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    address: { type: "string" },
                    city: { type: "string" },
                    state: { type: "string" },
                    country: { type: "string" },
                    latitude: { type: "number" },
                    longitude: { type: "number" },
                    type: { type: "string" }
                  }
                }
              }
            },
            required: ["suggestions"]
          };
          break;
        case 'company':
          prompt = `Suggest 5 well-known companies that match: "${query}". Include company names and industries.`;
          responseSchema = {
            type: "object",
            properties: {
              suggestions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    industry: { type: "string" },
                    description: { type: "string" }
                  }
                }
              }
            },
            required: ["suggestions"]
          };
          break;
        case 'brand':
          prompt = `Suggest 5 popular brands that match: "${query}". Include brand names and categories.`;
          responseSchema = {
            type: "object",
            properties: {
              suggestions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    category: { type: "string" },
                    description: { type: "string" }
                  }
                }
              }
            },
            required: ["suggestions"]
          };
          break;
        default:
          prompt = `Provide 5 relevant suggestions for: "${query}"`;
          responseSchema = {
            type: "object",
            properties: {
              suggestions: {
                type: "array",
                items: { type: "string" }
              }
            },
            required: ["suggestions"]
          };
      }

      const response = await Core.InvokeLLM({
        prompt,
        response_json_schema: responseSchema,
        add_context_from_internet: true
      });

      if (response && response.suggestions) {
        // Normalize suggestions to match Suggestion interface
        const normalizedSuggestions: Suggestion[] = response.suggestions.map((suggestion: any) => {
          if (typeof suggestion === 'string') {
            return { name: suggestion };
          }
          return suggestion;
        });
        
        setSuggestions(normalizedSuggestions);
        setShowSuggestions(true);
        setSelectedIndex(-1);
        
        // Show modal for suggestions on mobile
        if (normalizedSuggestions.length > 0) {
          setModalVisible(true);
          animateModal(true);
        }
      }
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      setSuggestions([]);
      setShowSuggestions(false);
      setModalVisible(false);
    }
    setIsLoading(false);
  };

  const animateModal = (show: boolean) => {
    if (show) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleInputChange = (text: string) => {
    onChange(text);
    setSelectedIndex(-1);
    
    // Animate input when typing
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.02,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleSuggestionPress = (suggestion: Suggestion) => {
    Vibration.vibrate(50);
    
    const suggestionText = type === 'location' 
      ? `${suggestion.address}${suggestion.city ? `, ${suggestion.city}` : ''}`
      : suggestion.name || (typeof suggestion === 'string' ? suggestion : '');
    
    onChange(suggestionText);
    if (onSelect) onSelect(suggestion);
    
    setShowSuggestions(false);
    setModalVisible(false);
    setSelectedIndex(-1);
    animateModal(false);
    
    // Blur input to close keyboard
    inputRef.current?.blur();
  };

  const handleInputFocus = () => {
    setInputFocused(true);
    if (suggestions.length > 0) {
      setShowSuggestions(true);
      setModalVisible(true);
      animateModal(true);
    }
  };

  const handleInputBlur = () => {
    setInputFocused(false);
    // Delay closing to allow for suggestion selection
    setTimeout(() => {
      if (!modalVisible) {
        setShowSuggestions(false);
      }
    }, 200);
  };

  const closeModal = () => {
    setModalVisible(false);
    setShowSuggestions(false);
    animateModal(false);
    Keyboard.dismiss();
  };

  const getTypeIcon = (suggestionType?: string) => {
    switch (suggestionType || type) {
      case 'location':
        return 'location';
      case 'company':
        return 'business';
      case 'brand':
        return 'star';
      default:
        return 'search';
    }
  };

  const getTypeColors = (suggestionType?: string) => {
    switch (suggestionType || type) {
      case 'location':
        return {
          gradient: ['#dbeafe', '#bfdbfe'] as [string, string],
          iconColor: '#3b82f6',
          textColor: '#1d4ed8',
          badgeColor: '#eff6ff',
        };
      case 'company':
        return {
          gradient: ['#d1fae5', '#bbf7d0'] as [string, string],
          iconColor: '#10b981',
          textColor: '#065f46',
          badgeColor: '#ecfdf5',
        };
      case 'brand':
        return {
          gradient: ['#f3e8ff', '#e9d5ff'] as [string, string],
          iconColor: '#8b5cf6',
          textColor: '#6b21a8',
          badgeColor: '#faf5ff',
        };
      default:
        return {
          gradient: ['#f1f5f9', '#e2e8f0'] as [string, string],
          iconColor: '#64748b',
          textColor: '#475569',
          badgeColor: '#f8fafc',
        };
    }
  };

  const renderSuggestion = ({ item, index }: { item: Suggestion; index: number }) => {
    const isSelected = index === selectedIndex;
    const colors = getTypeColors(type);
    const displayText = type === 'location' 
      ? `${item.address}${item.city ? `, ${item.city}` : ''}`
      : item.name || (typeof item === 'string' ? item : '');

    return (
      <TouchableOpacity
        style={[
          styles.suggestionItem,
          isSelected && styles.suggestionItemSelected
        ]}
        onPress={() => handleSuggestionPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.suggestionContent}>
          <View style={[
            styles.suggestionIcon,
            { backgroundColor: colors.iconColor + '20' }
          ]}>
            <Ionicons
              name={getTypeIcon(type)}
              size={20}
              color={colors.iconColor}
            />
          </View>
          
          <View style={styles.suggestionTextContainer}>
            <Text style={[
              styles.suggestionTitle,
              isSelected && { color: colors.textColor }
            ]}>
              {displayText}
            </Text>
            
            {item.description && (
              <Text style={[
                styles.suggestionDescription,
                isSelected && { color: colors.textColor, opacity: 0.8 }
              ]}>
                {item.description}
              </Text>
            )}
            
            {type === 'location' && item.state && (
              <View style={styles.locationDetails}>
                <Ionicons name="sparkles" size={12} color={colors.iconColor} />
                <Text style={[
                  styles.locationText,
                  isSelected && { color: colors.textColor }
                ]}>
                  {item.state}, {item.country}
                </Text>
              </View>
            )}
          </View>
          
          {(item.industry || item.category) && (
            <View style={[
              styles.suggestionBadge,
              { backgroundColor: colors.badgeColor }
            ]}>
              <Text style={[
                styles.suggestionBadgeText,
                { color: colors.textColor }
              ]}>
                {item.industry || item.category}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, style]}>
      <Animated.View style={[styles.inputContainer, { transform: [{ scale: scaleAnim }] }]}>
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            inputFocused && styles.inputFocused,
            multiline && styles.inputMultiline,
            disabled && styles.inputDisabled
          ]}
          value={value}
          onChangeText={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          placeholder={placeholder}
          placeholderTextColor={ElaviewColors.textSecondary}
          editable={!disabled}
          multiline={multiline}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
        
        {isLoading && (
          <View style={styles.loadingContainer}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
              style={styles.loadingGradient}
            >
              <ActivityIndicator size="small" color="white" />
            </LinearGradient>
          </View>
        )}
      </Animated.View>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="none"
        onRequestClose={closeModal}
      >
        <BlurView intensity={50} style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismissArea}
            activeOpacity={1}
            onPress={closeModal}
          />
          
          <Animated.View
            style={[
              styles.suggestionsContainer,
              {
                transform: [
                  {
                    translateY: slideAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [height, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.suggestionsHeader}>
              <Text style={styles.suggestionsTitle}>
                {type === 'location' ? 'Locations' : 
                 type === 'company' ? 'Companies' : 
                 type === 'brand' ? 'Brands' : 'Suggestions'}
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeModal}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color={ElaviewColors.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={suggestions}
              renderItem={renderSuggestion}
              keyExtractor={(item, index) => index.toString()}
              style={styles.suggestionsList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.suggestionsContent}
            />
          </Animated.View>
        </BlurView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  inputContainer: {
    position: 'relative',
  },
  input: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.md,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    fontSize: 16,
    color: ElaviewColors.text,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    minHeight: 50,
  },
  inputFocused: {
    borderColor: ElaviewColors.primary,
    backgroundColor: ElaviewColors.background,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  inputMultiline: {
    textAlignVertical: 'top',
    paddingTop: ElaviewSpacing.md,
  },
  inputDisabled: {
    backgroundColor: ElaviewColors.border,
    opacity: 0.6,
  },
  loadingContainer: {
    position: 'absolute',
    right: ElaviewSpacing.md,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  loadingGradient: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalDismissArea: {
    flex: 1,
  },
  suggestionsContainer: {
    backgroundColor: ElaviewColors.background,
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    maxHeight: height * 0.7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 12,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: ElaviewSpacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  suggestionsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ElaviewColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  suggestionsList: {
    flex: 1,
  },
  suggestionsContent: {
    padding: ElaviewSpacing.md,
  },
  suggestionItem: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  suggestionItemSelected: {
    borderColor: ElaviewColors.primary,
    backgroundColor: ElaviewColors.primary + '10',
    shadowColor: ElaviewColors.primary,
    shadowOpacity: 0.2,
    transform: [{ scale: 1.02 }],
  },
  suggestionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ElaviewSpacing.md,
  },
  suggestionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
  },
  suggestionTextContainer: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  suggestionDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.xs,
  },
  locationDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.xs,
  },
  locationText: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
  },
  suggestionBadge: {
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.sm,
    marginLeft: ElaviewSpacing.sm,
  },
  suggestionBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
});