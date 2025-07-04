// File: src/components/RequestChangeModal.tsx
// Mobile-optimized request change modal with calendar and pricing

import React, { useState, useEffect } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { 
  format, 
  addDays, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameMonth, 
  isToday, 
  isBefore, 
  isAfter, 
  isWithinInterval, 
  isSameDay, 
  differenceInCalendarDays 
} from 'date-fns';
import { ElaviewColors, ElaviewSpacing, ElaviewBorderRadius } from '../constants/design';
import { BookingService, MessageService } from '../entities/all';

// Mock services for missing methods
const Booking = {
  filter: async (criteria: any) => Promise.resolve([])
};

const Message = {
  create: async (data: any) => Promise.resolve({ id: '1', ...data })
};

interface RequestChangeModalProps {
  booking: {
    id: string;
    start_date: string;
    end_date: string;
    total_amount: number;
    campaign_name?: string;
    advertiser_id: string;
    owner_id: string;
  } | null;
  space: {
    id: string;
    pricing: {
      daily_rate: number;
    };
  } | null;
  isOpen: boolean;
  onClose: () => void;
}

const { width, height } = Dimensions.get('window');

// Custom Calendar Component for Changes
const CalendarView = ({ 
  startDate, 
  endDate, 
  hoveredDate, 
  onDateSelect, 
  onDateHover,
  unavailableDates, 
  booking,
  isLoading 
}: {
  startDate: Date | null;
  endDate: Date | null;
  hoveredDate: Date | null;
  onDateSelect: (date: Date) => void;
  onDateHover: (date: Date) => void;
  unavailableDates: string[];
  booking: any;
  isLoading: boolean;
}) => {
  const [currentMonth, setCurrentMonth] = useState(
    booking ? new Date(booking.start_date) : new Date()
  );
  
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

    if (startDate && !endDate && hoveredDate && isAfter(hoveredDate, startDate)) {
      if (isWithinInterval(date, { start: startDate, end: hoveredDate })) return 'in-range';
    }

    if (booking && isWithinInterval(date, { start: new Date(booking.start_date), end: new Date(booking.end_date) })) return 'current';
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
      case 'in-range':
        return [baseStyle, styles.inRangeDay];
      case 'current':
        return [baseStyle, styles.currentDay];
      case 'available':
        return [baseStyle, styles.availableDay];
      default:
        return baseStyle;
    }
  };

  const handleDatePress = (date: Date) => {
    const status = getDayStatus(date);
    if (status !== 'past' && status !== 'booked' && !isLoading) {
      onDateSelect(date);
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      if (direction === 'next') {
        newMonth.setMonth(prev.getMonth() + 1);
      } else {
        newMonth.setMonth(prev.getMonth() - 1);
      }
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
              getDayStatus(date) === 'current' ? styles.currentDayText : null,
              isToday(date) ? styles.todayText : null,
              !isSameMonth(date, currentMonth) ? styles.otherMonthText : null
            ]}>
              {format(date, 'd')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.calendarLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#10b981' }]} />
          <Text style={styles.legendText}>Current</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: ElaviewColors.primary }]} />
          <Text style={styles.legendText}>New</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#ef4444' }]} />
          <Text style={styles.legendText}>Booked</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#e5e7eb' }]} />
          <Text style={styles.legendText}>Past</Text>
        </View>
      </View>
    </View>
  );
};

export default function RequestChangeModal({ 
  booking, 
  space, 
  isOpen, 
  onClose 
}: RequestChangeModalProps) {
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);
  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [slideAnim] = useState(new Animated.Value(height));

  useEffect(() => {
    if (isOpen) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
      
      if (space && booking) {
        setStartDate(new Date(booking.start_date));
        setEndDate(new Date(booking.end_date));
        loadUnavailableDates();
      }
    } else {
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isOpen, space, booking]);

  const loadUnavailableDates = async () => {
    if (!space?.id) return;
    
    setIsLoading(true);
    try {
      const bookings = await Booking.filter({ 
        space_id: space.id, 
        status: { $in: ['confirmed', 'active'] } 
      });
      
      const unavailable: string[] = [];
      bookings.forEach(b => {
        if (b.id === booking?.id) return;
        eachDayOfInterval({ start: new Date(b.start_date), end: new Date(b.end_date) }).forEach(day => {
          unavailable.push(format(day, 'yyyy-MM-dd'));
        });
      });
      setUnavailableDates(unavailable);
    } catch (error) {
      console.error('Error loading unavailable dates:', error);
    }
    setIsLoading(false);
  };

  const handleDateSelect = (date: Date) => {
    if (startDate && !endDate) {
      if (isBefore(date, startDate)) {
        setStartDate(date);
      } else {
        const range = { start: startDate, end: date };
        const isConflict = unavailableDates.some(d => isWithinInterval(new Date(d), range));
        if (isConflict) {
          Alert.alert(
            'Date Conflict',
            'Your new selection includes unavailable dates. Please choose a different range.'
          );
          if (booking) {
            setStartDate(new Date(booking.start_date));
            setEndDate(new Date(booking.end_date));
          }
        } else {
          setEndDate(date);
        }
      }
    } else {
      setStartDate(date);
      setEndDate(null);
    }
  };

  const handleDateHover = (date: Date) => {
    setHoveredDate(date);
  };

  const dailyRate = space?.pricing?.daily_rate || 0;
  const originalDuration = booking ? differenceInCalendarDays(new Date(booking.end_date), new Date(booking.start_date)) + 1 : 0;
  const newDuration = startDate && endDate ? differenceInCalendarDays(endDate, startDate) + 1 : 0;
  const newTotalAmount = newDuration * dailyRate;
  const priceDifference = booking ? newTotalAmount - booking.total_amount : 0;

  const handleSubmitRequest = async () => {
    if (!startDate || !endDate) {
      Alert.alert('Error', 'Please select a valid date range.');
      return;
    }
    
    if (!booking || !space) {
      Alert.alert('Error', 'Missing booking or space information.');
      return;
    }
    
    setIsLoading(true);
    try {
      await Message.create({
        sender_id: booking.advertiser_id,
        recipient_id: booking.owner_id,
        booking_id: booking.id,
        space_id: space.id,
        message_type: 'campaign_change_request',
        content: `Change Request for "${booking.campaign_name || 'Campaign'}":\n${message}`,
        system_data: {
          booking_id: booking.id,
          original_start_date: booking.start_date,
          original_end_date: booking.end_date,
          new_start_date: format(startDate, 'yyyy-MM-dd'),
          new_end_date: format(endDate, 'yyyy-MM-dd'),
          price_difference: priceDifference,
          new_total_amount: newTotalAmount,
          request_status: 'pending',
        }
      });
      
      Alert.alert('Success', 'Your change request has been sent to the property owner.');
      onClose();
    } catch (error) {
      console.error('Error sending change request:', error);
      Alert.alert('Error', 'Failed to send request. Please try again.');
    }
    setIsLoading(false);
  };

  if (!booking || !space) return null;

  return (
    <Modal
      visible={isOpen}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
    >
      <BlurView intensity={50} style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <TouchableOpacity
            style={styles.dismissArea}
            activeOpacity={1}
            onPress={onClose}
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
                  colors={['#f59e0b', '#d97706'] as [string, string]}
                  style={styles.headerGradient}
                >
                  <View style={styles.headerContent}>
                    <View style={styles.headerInfo}>
                      <Text style={styles.headerTitle}>Request Campaign Changes</Text>
                      <Text style={styles.headerSubtitle}>Modify your booking dates</Text>
                    </View>
                    <TouchableOpacity
                      onPress={onClose}
                      style={styles.closeButton}
                    >
                      <Ionicons name="close" size={24} color="white" />
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </View>

              <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.contentContainer}>
                  {/* Calendar */}
                  <CalendarView
                    startDate={startDate}
                    endDate={endDate}
                    hoveredDate={hoveredDate}
                    onDateSelect={handleDateSelect}
                    onDateHover={handleDateHover}
                    unavailableDates={unavailableDates}
                    booking={booking}
                    isLoading={isLoading}
                  />

                  {/* Change Summary */}
                  <View style={styles.summaryContainer}>
                    <Text style={styles.summaryTitle}>Change Summary</Text>
                    
                    <View style={styles.summaryCard}>
                      <View style={styles.summarySection}>
                        <Text style={styles.summaryLabel}>Original Dates</Text>
                        <Text style={styles.summaryValue}>
                          {format(new Date(booking.start_date), 'MMM d, yyyy')} - {format(new Date(booking.end_date), 'MMM d, yyyy')}
                        </Text>
                        <Text style={styles.summaryDetails}>
                          {originalDuration} days · ${booking.total_amount.toLocaleString()}
                        </Text>
                      </View>
                      
                      <View style={styles.summarySection}>
                        <Text style={styles.summaryLabel}>New Dates</Text>
                        {startDate && endDate ? (
                          <>
                            <Text style={styles.summaryValue}>
                              {format(startDate, 'MMM d, yyyy')} - {format(endDate, 'MMM d, yyyy')}
                            </Text>
                            <Text style={styles.summaryDetails}>
                              {newDuration} days · ${newTotalAmount.toLocaleString()}
                            </Text>
                          </>
                        ) : (
                          <Text style={styles.summaryPlaceholder}>Select a new date range</Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Price Difference */}
                  <View style={[
                    styles.priceContainer,
                    { backgroundColor: priceDifference >= 0 ? '#f0fdf4' : '#eff6ff' }
                  ]}>
                    <View style={styles.priceHeader}>
                      <Ionicons 
                        name="cash" 
                        size={24} 
                        color={priceDifference >= 0 ? '#10b981' : '#3b82f6'} 
                      />
                      <Text style={[
                        styles.priceTitle,
                        { color: priceDifference >= 0 ? '#10b981' : '#3b82f6' }
                      ]}>
                        Price Difference
                      </Text>
                    </View>
                    <Text style={[
                      styles.priceAmount,
                      { color: priceDifference >= 0 ? '#10b981' : '#3b82f6' }
                    ]}>
                      {priceDifference >= 0 ? '+' : ''}${priceDifference.toLocaleString()}
                    </Text>
                    <Text style={[
                      styles.priceDescription,
                      { color: priceDifference >= 0 ? '#16a34a' : '#2563eb' }
                    ]}>
                      {priceDifference >= 0 
                        ? 'Additional amount will be invoiced upon approval.' 
                        : 'Credit will be applied to your account upon approval.'
                      }
                    </Text>
                  </View>

                  {/* Message Input */}
                  <View style={styles.messageContainer}>
                    <Text style={styles.messageLabel}>Message to Owner (optional)</Text>
                    <TextInput
                      style={styles.messageInput}
                      value={message}
                      onChangeText={setMessage}
                      placeholder="Explain why you're requesting this change..."
                      placeholderTextColor={ElaviewColors.textSecondary}
                      multiline
                      numberOfLines={4}
                    />
                  </View>
                </View>
              </ScrollView>

              {/* Footer */}
              <View style={styles.footer}>
                <TouchableOpacity
                  style={[styles.submitButton, (isLoading || !startDate || !endDate) && styles.submitButtonDisabled]}
                  onPress={handleSubmitRequest}
                  disabled={isLoading || !startDate || !endDate}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[ElaviewColors.primary, ElaviewColors.primaryLight] as [string, string]}
                    style={styles.submitButtonGradient}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Ionicons name="send" size={16} color="white" />
                    )}
                    <Text style={styles.submitButtonText}>
                      {isLoading ? 'Sending Request...' : 'Submit Change Request'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={onClose}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  dismissArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.xl,
    maxHeight: height * 0.9,
    width: width * 0.95,
    maxWidth: 600,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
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
  },
  headerInfo: {
    flex: 1,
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
  scrollContent: {
    flex: 1,
  },
  contentContainer: {
    padding: ElaviewSpacing.lg,
  },
  
  // Calendar styles (reused from previous component)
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
    width: width / 7 - 12,
    height: 40,
    margin: 1,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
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
  inRangeDay: {
    backgroundColor: ElaviewColors.primary + '20',
    borderWidth: 1,
    borderColor: ElaviewColors.primary + '40',
  },
  currentDay: {
    backgroundColor: '#bbf7d0',
    borderWidth: 1,
    borderColor: '#10b981',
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
  currentDayText: {
    color: '#10b981',
  },
  todayText: {
    color: ElaviewColors.primary,
    fontWeight: '700',
  },
  otherMonthText: {
    color: ElaviewColors.textSecondary,
    opacity: 0.5,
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
  
  // Summary styles
  summaryContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.md,
  },
  summaryCard: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.lg,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  summarySection: {
    marginBottom: ElaviewSpacing.md,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.xs,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  summaryDetails: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },
  summaryPlaceholder: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    fontStyle: 'italic',
  },
  
  // Price styles
  priceContainer: {
    padding: ElaviewSpacing.lg,
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  priceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  priceTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginLeft: ElaviewSpacing.sm,
  },
  priceAmount: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: ElaviewSpacing.sm,
  },
  priceDescription: {
    fontSize: 14,
    textAlign: 'center',
  },
  
  // Message styles
  messageContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  messageLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.textSecondary,
    marginBottom: ElaviewSpacing.sm,
  },
  messageInput: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.md,
    padding: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  
  // Footer styles
  footer: {
    padding: ElaviewSpacing.lg,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
  },
  submitButton: {
    borderRadius: ElaviewBorderRadius.lg,
    marginBottom: ElaviewSpacing.md,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ElaviewSpacing.md,
    borderRadius: ElaviewBorderRadius.lg,
    minHeight: 56,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginLeft: ElaviewSpacing.sm,
  },
  cancelButton: {
    backgroundColor: ElaviewColors.background,
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.md,
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: ElaviewColors.text,
  },
});