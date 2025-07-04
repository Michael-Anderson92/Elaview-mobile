// File: src/components/CalendarBookingModal.tsx
// Mobile-optimized calendar booking modal with multi-step flow

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  Animated,
  Vibration,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { format, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isBefore, isAfter, isWithinInterval, isSameDay, differenceInDays } from 'date-fns';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';
import { Booking, BookingService } from '../entities/all';

interface CalendarBookingModalProps {
  area: {
    id: string;
    title: string;
    pricing: {
      daily_rate: number;
    };
    content_restrictions?: {
      prohibited_content?: string[];
    };
  } | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (bookingData: any) => void;
}

const { width, height } = Dimensions.get('window');

// Custom Calendar Component
const CalendarView = ({ 
  startDate, 
  endDate, 
  hoveredDate, 
  onDateSelect, 
  unavailableDates, 
  isLoading 
}: {
  startDate: Date | null;
  endDate: Date | null;
  hoveredDate: Date | null;
  onDateSelect: (date: Date) => void;
  unavailableDates: string[];
  isLoading: boolean;
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  const getDayStatus = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    if (isBefore(date, new Date()) && !isToday(date)) return 'past';
    if (unavailableDates.includes(dateStr)) return 'booked';

    if (startDate && isSameDay(date, startDate)) return 'selected-start';
    if (endDate && isSameDay(date, endDate)) return 'selected-end';
    if (startDate && endDate && isWithinInterval(date, { start: startDate, end: endDate })) return 'selected-middle';

    return 'available';
  };

  const getDayStyle = (date: Date) => {
    const status = getDayStatus(date);
    const baseStyle = styles.calendarDay;
    
    switch (status) {
      case 'past':
        return [baseStyle, styles.pastDay];
      case 'booked':
        return [baseStyle, styles.bookedDay];
      case 'selected-start':
      case 'selected-end':
        return [baseStyle, styles.selectedDay];
      case 'selected-middle':
        return [baseStyle, styles.selectedMiddleDay];
      case 'available':
        return [baseStyle, styles.availableDay];
      default:
        return baseStyle;
    }
  };

  const handleDatePress = (date: Date) => {
    const status = getDayStatus(date);
    if (status !== 'past' && status !== 'booked' && !isLoading) {
      Vibration.vibrate(50);
      onDateSelect(date);
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      newMonth.setMonth(prev.getMonth() + (direction === 'next' ? 1 : -1));
      return newMonth;
    });
  };

  return (
    <View style={styles.calendarContainer}>
      <View style={styles.calendarHeader}>
        <TouchableOpacity 
          style={styles.monthNavButton}
          onPress={() => navigateMonth('prev')}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={ElaviewColors.primary} />
        </TouchableOpacity>
        
        <Text style={styles.monthTitle}>
          {format(currentMonth, 'MMMM yyyy')}
        </Text>
        
        <TouchableOpacity 
          style={styles.monthNavButton}
          onPress={() => navigateMonth('next')}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-forward" size={20} color={ElaviewColors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.weekDaysContainer}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <Text key={day} style={styles.weekDayText}>
            {day.substring(0, 3)}
          </Text>
        ))}
      </View>

      <View style={styles.calendarGrid}>
        {daysInMonth.map(date => (
          <TouchableOpacity
            key={format(date, 'yyyy-MM-dd')}
            style={getDayStyle(date)}
            onPress={() => handleDatePress(date)}
            activeOpacity={0.7}
            disabled={isLoading}
          >
            <Text style={[
              styles.dayText,
              getDayStatus(date) === 'selected-start' || getDayStatus(date) === 'selected-end' ? styles.selectedDayText : null,
              isToday(date) ? styles.todayText : null,
              !isSameMonth(date, currentMonth) ? styles.otherMonthText : null
            ]}>
              {format(date, 'd')}
            </Text>
            {getDayStatus(date) === 'booked' && (
              <View style={styles.bookedIndicator} />
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.calendarLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: ElaviewColors.primary }]} />
          <Text style={styles.legendText}>Selected</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#ef4444' }]} />
          <Text style={styles.legendText}>Booked</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#e5e7eb' }]} />
          <Text style={styles.legendText}>Available</Text>
        </View>
      </View>
    </View>
  );
};

export default function CalendarBookingModal({ 
  area, 
  isOpen, 
  onClose, 
  onConfirm 
}: CalendarBookingModalProps) {
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [bookingDetails, setBookingDetails] = useState({
    campaign_name: '',
    brand_name: '',
    content_type: [] as string[],
    content_description: '',
    message: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [contentWarnings, setContentWarnings] = useState<string[]>([]);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [slideAnim] = useState(new Animated.Value(height));

  useEffect(() => {
    if (isOpen) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
      
      if (area) {
        loadUnavailableDates();
        checkContentRestrictions();
      }
    } else {
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isOpen, area, bookingDetails.content_type]);

  const loadUnavailableDates = async () => {
    if (!area) return;
    
    setIsLoading(true);
    try {
      const bookings = await BookingService.filter({ 
        area_id: area.id, 
        status: { $in: ['confirmed', 'active'] }
      });
      
      const unavailable: string[] = [];
      bookings.forEach(booking => {
        const start = new Date(booking.start_date);
        const end = new Date(booking.end_date);
        
        const days = eachDayOfInterval({ start, end });
        days.forEach(day => {
          unavailable.push(format(day, 'yyyy-MM-dd'));
        });
      });
      
      setUnavailableDates(unavailable);
    } catch (error) {
      console.error('Error loading bookings:', error);
    }
    setIsLoading(false);
  };

  const checkContentRestrictions = () => {
    if (!area?.content_restrictions?.prohibited_content || area.content_restrictions.prohibited_content.length === 0) {
      setContentWarnings([]);
      return;
    }
    
    const conflicts = bookingDetails.content_type.filter(type => 
      area.content_restrictions!.prohibited_content!.includes(type)
    );
    setContentWarnings(conflicts);
  };

  const handleDateSelect = (date: Date) => {
    setConflictError(null);

    if (startDate && !endDate) {
      if (isBefore(date, startDate)) {
        setStartDate(date);
        setEndDate(null);
      } else {
        const range = { start: startDate, end: date };
        const isConflict = unavailableDates.some(unavailableDateStr => 
          isWithinInterval(new Date(unavailableDateStr), range)
        );
        if (isConflict) {
          setConflictError('Your selection includes unavailable dates. Please choose a different range.');
          setStartDate(null);
          setEndDate(null);
        } else {
          setEndDate(date);
        }
      }
    } else {
      setStartDate(date);
      setEndDate(null);
    }
  };

  const getSelectedDates = () => {
    if (!startDate || !endDate) return [];
    const sortedRange = [startDate, endDate].sort((a, b) => a.getTime() - b.getTime());
    return eachDayOfInterval({ start: sortedRange[0], end: sortedRange[1] })
      .map(d => format(d, 'yyyy-MM-dd'));
  };

  const calculateTotal = () => {
    const dates = getSelectedDates();
    if (!dates.length || !area?.pricing?.daily_rate) return 0;
    return dates.length * area.pricing.daily_rate;
  };

  const handleContinue = () => {
    if (conflictError) return;
    if (!startDate || !endDate) {
      setConflictError('Please select a start and end date.');
      return;
    }
    setStep(2);
  };

  const contentTypes = [
    { value: 'alcohol', label: 'Alcohol/Beverages' },
    { value: 'tobacco', label: 'Tobacco Products' },
    { value: 'gambling', label: 'Gambling/Casino' },
    { value: 'adult_content', label: 'Adult Content' },
    { value: 'political', label: 'Political' },
    { value: 'religious', label: 'Religious' },
    { value: 'pharmaceutical', label: 'Pharmaceutical' },
    { value: 'weapons', label: 'Weapons/Military' },
    { value: 'fast_food', label: 'Fast Food' },
    { value: 'other', label: 'Other' }
  ];

  const handleContentTypeChange = (contentType: string) => {
    setBookingDetails(prev => ({
      ...prev,
      content_type: prev.content_type.includes(contentType)
        ? prev.content_type.filter(type => type !== contentType)
        : [...prev.content_type, contentType]
    }));
  };

  const validateDetailsForm = () => {
    const errors: { [key: string]: string } = {};
    if (!bookingDetails.campaign_name.trim()) errors.campaign_name = 'Campaign name is required.';
    if (!bookingDetails.brand_name.trim()) errors.brand_name = 'Brand name is required.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleConfirm = () => {
    if (!validateDetailsForm()) return;

    const sensitiveContent = ['alcohol', 'tobacco', 'gambling', 'adult_content', 'political', 'religious', 'pharmaceutical', 'weapons'];
    const hasSensitiveContent = bookingDetails.content_type.some(type => sensitiveContent.includes(type));
    const hasContentRestrictions = area?.content_restrictions?.prohibited_content?.length || 0 > 0;
    
    const needsApproval = hasSensitiveContent || hasContentRestrictions || contentWarnings.length > 0;

    if (contentWarnings.length > 0) {
      Alert.alert(
        'Content Warning',
        `This campaign contains content types that may not be allowed on this property: ${contentWarnings.map(c => contentTypes.find(t => t.value === c)?.label || c).join(', ')}. Your booking will be sent for manual review.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: proceedWithBooking }
        ]
      );
    } else {
      proceedWithBooking();
    }

    function proceedWithBooking() {
      const selectedDatesArray = getSelectedDates();
      const sortedDates = selectedDatesArray.sort();

      onConfirm({
        ...bookingDetails,
        start_date: sortedDates[0],
        end_date: sortedDates[sortedDates.length - 1],
        selected_dates: selectedDatesArray,
        total_amount: calculateTotal(),
        message: bookingDetails.message || '',
        needs_approval: needsApproval,
        sensitive_content: hasSensitiveContent
      });
      
      setStep(3);
    }
  };

  const resetModal = () => {
    setStartDate(null);
    setEndDate(null);
    setBookingDetails({ campaign_name: '', brand_name: '', content_type: [], content_description: '', message: '' });
    setStep(1);
    setConflictError(null);
    setFormErrors({});
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  if (!area) return null;

  const selectedDatesArray = getSelectedDates();

  return (
    <Modal
      visible={isOpen}
      animationType="none"
      transparent={true}
      onRequestClose={handleClose}
    >
      <BlurView intensity={50} style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <TouchableOpacity
            style={styles.dismissArea}
            activeOpacity={1}
            onPress={handleClose}
          />
          
          <Animated.View
            style={[
              styles.modalContainer,
              {
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <SafeAreaView style={styles.modalContent}>
              {/* Header */}
              <View style={styles.header}>
                <LinearGradient
                  colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                  style={styles.headerGradient}
                >
                  <View style={styles.headerContent}>
                    {step > 1 && (
                      <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => setStep(step - 1)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="chevron-back" size={24} color="white" />
                      </TouchableOpacity>
                    )}
                    <View style={styles.headerInfo}>
                      <Text style={styles.headerTitle}>{area.title}</Text>
                      <Text style={styles.headerSubtitle}>Create your booking</Text>
                    </View>
                    <TouchableOpacity
                      onPress={handleClose}
                      style={styles.closeButton}
                    >
                      <Ionicons name="close" size={24} color="white" />
                    </TouchableOpacity>
                  </View>
                  
                  {/* Step Indicator */}
                  <View style={styles.stepIndicator}>
                    {[1, 2, 3].map(i => (
                      <View 
                        key={i}
                        style={[
                          styles.stepBar,
                          i <= step ? styles.stepBarActive : styles.stepBarInactive
                        ]}
                      />
                    ))}
                  </View>
                </LinearGradient>
              </View>

              <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {step === 1 && (
                  <View style={styles.stepContent}>
                    <CalendarView
                      startDate={startDate}
                      endDate={endDate}
                      hoveredDate={hoveredDate}
                      onDateSelect={handleDateSelect}
                      unavailableDates={unavailableDates}
                      isLoading={isLoading}
                    />
                    
                    {conflictError && (
                      <View style={styles.errorContainer}>
                        <Ionicons name="warning" size={20} color="#ef4444" />
                        <Text style={styles.errorText}>{conflictError}</Text>
                      </View>
                    )}

                    {selectedDatesArray.length > 0 && (
                      <View style={styles.selectionSummary}>
                        <View style={styles.summaryHeader}>
                          <Ionicons name="calendar" size={20} color="#10b981" />
                          <Text style={styles.summaryTitle}>Selected Dates:</Text>
                          <View style={styles.daysBadge}>
                            <Text style={styles.daysBadgeText}>{selectedDatesArray.length} days</Text>
                          </View>
                        </View>
                        <Text style={styles.dateRange}>
                          {startDate && endDate ? 
                            `${format(startDate, 'MMM d, yyyy')} - ${format(endDate, 'MMM d, yyyy')}`
                            : (startDate ? `From ${format(startDate, 'MMM d, yyyy')}` : 'Select a start date')
                          }
                        </Text>
                        <View style={styles.totalContainer}>
                          <Text style={styles.totalLabel}>Total:</Text>
                          <Text style={styles.totalAmount}>${calculateTotal().toLocaleString()}</Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {step === 2 && (
                  <View style={styles.stepContent}>
                    {/* Campaign Details */}
                    <View style={styles.formSection}>
                      <Text style={styles.sectionTitle}>Campaign Details</Text>
                      
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Campaign Name *</Text>
                        <TextInput
                          style={styles.input}
                          value={bookingDetails.campaign_name}
                          onChangeText={(text) => {
                            setBookingDetails(prev => ({...prev, campaign_name: text}));
                            if (formErrors.campaign_name) setFormErrors(prev => ({...prev, campaign_name: ''}));
                          }}
                          placeholder="e.g., Summer Sale 2024"
                          placeholderTextColor={ElaviewColors.textSecondary}
                        />
                        {formErrors.campaign_name && <Text style={styles.errorText}>{formErrors.campaign_name}</Text>}
                      </View>
                      
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Brand Name *</Text>
                        <TextInput
                          style={styles.input}
                          value={bookingDetails.brand_name}
                          onChangeText={(text) => {
                            setBookingDetails(prev => ({...prev, brand_name: text}));
                            if (formErrors.brand_name) setFormErrors(prev => ({...prev, brand_name: ''}));
                          }}
                          placeholder="e.g., Nike, Coca-Cola"
                          placeholderTextColor={ElaviewColors.textSecondary}
                        />
                        {formErrors.brand_name && <Text style={styles.errorText}>{formErrors.brand_name}</Text>}
                      </View>
                    </View>

                    {/* Content Types */}
                    <View style={styles.formSection}>
                      <Text style={styles.sectionTitle}>Content Types</Text>
                      <View style={styles.contentTypeGrid}>
                        {contentTypes.map(type => (
                          <TouchableOpacity
                            key={type.value}
                            style={[
                              styles.contentTypeItem,
                              bookingDetails.content_type.includes(type.value) && styles.contentTypeSelected,
                              contentWarnings.includes(type.value) && styles.contentTypeWarning
                            ]}
                            onPress={() => handleContentTypeChange(type.value)}
                            activeOpacity={0.7}
                          >
                            <Ionicons 
                              name={bookingDetails.content_type.includes(type.value) ? "checkbox" : "square-outline"} 
                              size={20} 
                              color={contentWarnings.includes(type.value) ? "#ef4444" : ElaviewColors.primary} 
                            />
                            <Text style={[
                              styles.contentTypeLabel,
                              contentWarnings.includes(type.value) && styles.contentTypeWarningText
                            ]}>
                              {type.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                      
                      {contentWarnings.length > 0 && (
                        <View style={styles.warningContainer}>
                          <Ionicons name="warning" size={20} color="#ef4444" />
                          <Text style={styles.warningText}>
                            This property doesn't allow: {contentWarnings.map(c => contentTypes.find(t => t.value === c)?.label || c).join(', ')}.
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Additional Details */}
                    <View style={styles.formSection}>
                      <Text style={styles.sectionTitle}>Additional Details</Text>
                      
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Content Description</Text>
                        <TextInput
                          style={[styles.input, styles.textArea]}
                          value={bookingDetails.content_description}
                          onChangeText={(text) => setBookingDetails(prev => ({...prev, content_description: text}))}
                          placeholder="Brief description of your advertising content..."
                          placeholderTextColor={ElaviewColors.textSecondary}
                          multiline
                          numberOfLines={3}
                        />
                      </View>
                      
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Message to Property Owner</Text>
                        <TextInput
                          style={[styles.input, styles.textArea]}
                          value={bookingDetails.message}
                          onChangeText={(text) => setBookingDetails(prev => ({...prev, message: text}))}
                          placeholder="Hi! I'd like to book this area for our upcoming campaign..."
                          placeholderTextColor={ElaviewColors.textSecondary}
                          multiline
                          numberOfLines={4}
                        />
                      </View>
                    </View>

                    {/* Booking Summary */}
                    <View style={styles.bookingSummary}>
                      <Text style={styles.summaryTitle}>Booking Summary</Text>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Dates:</Text>
                        <Text style={styles.summaryValue}>{selectedDatesArray.length} days selected</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Daily Rate:</Text>
                        <Text style={styles.summaryValue}>${area.pricing?.daily_rate}/day</Text>
                      </View>
                      <View style={styles.summaryRowTotal}>
                        <Text style={styles.summaryLabelTotal}>Total:</Text>
                        <Text style={styles.summaryValueTotal}>${calculateTotal().toLocaleString()}</Text>
                      </View>
                    </View>
                  </View>
                )}

                {step === 3 && (
                  <View style={styles.successContainer}>
                    <View style={styles.successIcon}>
                      <Ionicons name="checkmark-circle" size={60} color="#10b981" />
                    </View>
                    <Text style={styles.successTitle}>Request Sent!</Text>
                    <Text style={styles.successMessage}>
                      Your booking request has been sent to the property owner. 
                      You'll receive a notification when they respond.
                    </Text>
                    <View style={styles.nextStepsContainer}>
                      <Text style={styles.nextStepsTitle}>Next Steps</Text>
                      <View style={styles.nextStepItem}>
                        <Ionicons name="ellipse" size={8} color={ElaviewColors.primary} />
                        <Text style={styles.nextStepText}>Owner will review your request</Text>
                      </View>
                      <View style={styles.nextStepItem}>
                        <Ionicons name="ellipse" size={8} color={ElaviewColors.primary} />
                        <Text style={styles.nextStepText}>You'll receive an invoice if approved</Text>
                      </View>
                      <View style={styles.nextStepItem}>
                        <Ionicons name="ellipse" size={8} color={ElaviewColors.primary} />
                        <Text style={styles.nextStepText}>Messages will be available in your inbox</Text>
                      </View>
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Footer */}
              <View style={styles.footer}>
                {step === 1 && (
                  <TouchableOpacity
                    style={[styles.continueButton, (!startDate || !endDate || conflictError) && styles.continueButtonDisabled]}
                    onPress={handleContinue}
                    disabled={!startDate || !endDate || !!conflictError}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                      style={styles.continueButtonGradient}
                    >
                      <Text style={styles.continueButtonText}>
                        Continue ({selectedDatesArray.length > 0 ? `${selectedDatesArray.length} days selected` : 'Select Dates'})
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
                
                {step === 2 && (
                  <View style={styles.footerButtonRow}>
                    <TouchableOpacity
                      style={styles.backFooterButton}
                      onPress={() => setStep(1)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.backFooterButtonText}>Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.confirmButton}
                      onPress={handleConfirm}
                      activeOpacity={0.8}
                    >
                      <LinearGradient
                        colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                        style={styles.confirmButtonGradient}
                      >
                        <Ionicons name="chatbubbles" size={16} color="white" />
                        <Text style={styles.confirmButtonText}>Send Request</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}
                
                {step === 3 && (
                  <TouchableOpacity
                    style={styles.continueButton}
                    onPress={handleClose}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['#10b981', '#059669'] as [string, string]}
                      style={styles.continueButtonGradient}
                    >
                      <Ionicons name="chatbubbles" size={16} color="white" />
                      <Text style={styles.continueButtonText}>View Messages</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            </SafeAreaView>
          </Animated.View>
        </KeyboardAvoidingView>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: ElaviewColors.background,
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    maxHeight: height * 0.95,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 12,
  },
  modalContent: {
    flex: 1,
  },
  header: {
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  headerGradient: {
    padding: ElaviewSpacing.lg,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ElaviewSpacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: ElaviewSpacing.md,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: ElaviewSpacing.sm,
  },
  stepBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  stepBarActive: {
    backgroundColor: 'white',
  },
  stepBarInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  scrollContent: {
    flex: 1,
  },
  stepContent: {
    padding: ElaviewSpacing.lg,
  },
  
  // Calendar styles
  calendarContainer: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.lg,
    marginBottom: ElaviewSpacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  monthNavButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ElaviewColors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
  },
  weekDaysContainer: {
    flexDirection: 'row',
    marginBottom: ElaviewSpacing.md,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: ElaviewSpacing.lg,
  },
  calendarDay: {
    width: width / 7 - 8,
    height: 40,
    margin: 1,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  pastDay: {
    backgroundColor: '#f3f4f6',
    opacity: 0.5,
  },
  bookedDay: {
    backgroundColor: '#fecaca',
    borderWidth: 1,
    borderColor: '#f87171',
  },
  selectedDay: {
    backgroundColor: ElaviewColors.primary,
  },
  selectedMiddleDay: {
    backgroundColor: ElaviewColors.primary + '40',
    borderWidth: 1,
    borderColor: ElaviewColors.primary,
  },
  availableDay: {
    backgroundColor: 'transparent',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  selectedDayText: {
    color: 'white',
  },
  todayText: {
    color: ElaviewColors.primary,
    fontWeight: '700',
  },
  otherMonthText: {
    color: ElaviewColors.textSecondary,
    opacity: 0.5,
  },
  bookedIndicator: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
  },
  calendarLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ElaviewSpacing.xs,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
  },
  
  // Error and selection styles
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    marginBottom: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    marginLeft: ElaviewSpacing.sm,
    flex: 1,
  },
  selectionSummary: {
    backgroundColor: '#f0fdf4',
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    marginBottom: ElaviewSpacing.lg,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#166534',
    marginLeft: ElaviewSpacing.sm,
    flex: 1,
  },
  daysBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: ElaviewSpacing.sm,
    paddingVertical: ElaviewSpacing.xs,
    borderRadius: ElaviewBorderRadius.sm,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  daysBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },
  dateRange: {
    fontSize: 14,
    color: '#16a34a',
    marginBottom: ElaviewSpacing.md,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#166534',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#16a34a',
  },
  
  // Form styles
  formSection: {
    marginBottom: ElaviewSpacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  inputContainer: {
    marginBottom: ElaviewSpacing.md,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.sm,
  },
  input: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.md,
    padding: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    minHeight: 50,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  contentTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ElaviewSpacing.sm,
  },
  contentTypeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ElaviewColors.background,
    padding: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.md,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    minWidth: '48%',
  },
  contentTypeSelected: {
    backgroundColor: ElaviewColors.primary + '20',
    borderColor: ElaviewColors.primary,
  },
  contentTypeWarning: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  contentTypeLabel: {
    fontSize: 14,
    color: ElaviewColors.text,
    marginLeft: ElaviewSpacing.sm,
    flex: 1,
  },
  contentTypeWarningText: {
    color: '#ef4444',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.md,
    marginTop: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  warningText: {
    fontSize: 14,
    color: '#ef4444',
    marginLeft: ElaviewSpacing.sm,
    flex: 1,
  },
  bookingSummary: {
    backgroundColor: ElaviewColors.background,
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ElaviewSpacing.sm,
  },
  summaryLabel: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.text,
  },
  summaryRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: ElaviewSpacing.md,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
    marginTop: ElaviewSpacing.sm,
  },
  summaryLabelTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: ElaviewColors.text,
  },
  summaryValueTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.primary,
  },
  
  // Success styles
  successContainer: {
    alignItems: 'center',
    padding: ElaviewSpacing.xl,
  },
  successIcon: {
    marginBottom: ElaviewSpacing.lg,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10b981',
    marginBottom: ElaviewSpacing.md,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.lg,
  },
  nextStepsContainer: {
    backgroundColor: ElaviewColors.background,
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  nextStepsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  nextStepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  nextStepText: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    marginLeft: ElaviewSpacing.sm,
  },
  
  // Footer styles
  footer: {
    padding: ElaviewSpacing.lg,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
  },
  continueButton: {
    borderRadius: ElaviewBorderRadius.lg,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonGradient: {
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  footerButtonRow: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  backFooterButton: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.md,
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  backFooterButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: ElaviewColors.text,
  },
  confirmButton: {
    flex: 1,
    borderRadius: ElaviewBorderRadius.lg,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  confirmButtonGradient: {
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginLeft: ElaviewSpacing.sm,
  },
});