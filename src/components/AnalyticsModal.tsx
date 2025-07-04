// File: src/components/AnalyticsModal.tsx
// Mobile-optimized analytics modal with enhanced viewing experience

import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  StatusBar,
  Alert,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import SpaceAnalytics from './SpaceAnalytics';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface AnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  space: any;
}

const AnalyticsModal: React.FC<AnalyticsModalProps> = ({ isOpen, onClose, space }) => {
  if (!space) return null;

  const handleExport = () => {
    Vibration.vibrate(50);
    Alert.alert(
      'Export Report',
      'Analytics report will be exported as PDF',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Export', onPress: () => console.log('Exporting analytics report for:', space.title) }
      ]
    );
  };

  const handleShare = () => {
    Vibration.vibrate(50);
    Alert.alert(
      'Share Report',
      'Share analytics report with others',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Share', onPress: () => console.log('Sharing analytics report for:', space.title) }
      ]
    );
  };

  const handleClose = () => {
    Vibration.vibrate(50);
    onClose();
  };

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#3B82F6" />
        
        {/* Enhanced Header */}
        <View style={styles.header}>
          <LinearGradient
            colors={['#3B82F6', '#1E40AF'] as [string, string]}
            style={styles.headerGradient}
          >
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIcon}>
                  <Ionicons name="bar-chart" size={32} color="white" />
                </View>
                <View style={styles.headerText}>
                  <Text style={styles.headerTitle}>Analytics Dashboard</Text>
                  <Text style={styles.headerSubtitle} numberOfLines={1}>
                    Comprehensive insights for "{space.title}"
                  </Text>
                </View>
              </View>
              
              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.headerActionButton}
                  onPress={handleExport}
                  activeOpacity={0.8}
                >
                  <Ionicons name="download" size={16} color="#3B82F6" />
                  <Text style={styles.headerActionText}>Export</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.headerActionButton}
                  onPress={handleShare}
                  activeOpacity={0.8}
                >
                  <Ionicons name="share" size={16} color="#3B82F6" />
                  <Text style={styles.headerActionText}>Share</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeButton}
                  activeOpacity={0.8}
                >
                  <View style={styles.closeButtonBackground}>
                    <Ionicons name="close" size={20} color="#3B82F6" />
                  </View>
                </TouchableOpacity>
              </View>
            </View>
            
            {/* Enhanced Space Info Bar */}
            <View style={styles.spaceInfoBar}>
              <View style={styles.infoChips}>
                <View style={styles.infoChip}>
                  <View style={styles.liveIndicator} />
                  <Ionicons name="pulse" size={16} color="white" />
                  <Text style={styles.infoChipText}>Live Analytics</Text>
                </View>
                
                <View style={styles.infoChip}>
                  <Ionicons name="calendar" size={16} color="white" />
                  <Text style={styles.infoChipText}>Last 6 Months</Text>
                </View>
                
                <View style={styles.infoChip}>
                  <Ionicons name="eye" size={16} color="white" />
                  <Text style={styles.infoChipText}>Real-time Data</Text>
                </View>
                
                <View style={styles.aiChip}>
                  <Ionicons name="sparkles" size={16} color="#8B5CF6" />
                  <Text style={styles.aiChipText}>AI-Powered Insights</Text>
                </View>
              </View>
            </View>

            {/* Quick Stats Preview */}
            <View style={styles.quickStats}>
              {[
                { label: 'Traffic Score', value: `${space.traffic_score || 75}/100`, color: '#3B82F6' },
                { label: 'Daily Rate', value: `${space.pricing?.daily_rate || 100}`, color: '#10B981' },
                { label: 'Status', value: space.status || 'Active', color: '#8B5CF6' },
                { label: 'Location Type', value: space.type?.replace('_', ' ') || 'Premium', color: '#F59E0B' }
              ].map((stat, index) => (
                <View key={index} style={styles.quickStat}>
                  <Text style={styles.quickStatLabel}>{stat.label}</Text>
                  <Text style={[styles.quickStatValue, { color: stat.color }]}>{stat.value}</Text>
                </View>
              ))}
            </View>
          </LinearGradient>
        </View>

        {/* Enhanced Content Area */}
        <View style={styles.content}>
          <LinearGradient
            colors={['#F8FAFC', '#EFF6FF'] as [string, string]}
            style={styles.contentGradient}
          >
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              bounces={true}
            >
              <SpaceAnalytics space={space} />
            </ScrollView>
          </LinearGradient>
        </View>

        {/* Enhanced Footer */}
        <View style={styles.footer}>
          <BlurView intensity={10} style={styles.footerBlur}>
            <View style={styles.footerContent}>
              <View style={styles.footerInfo}>
                <View style={styles.footerInfoItem}>
                  <View style={styles.liveIndicator} />
                  <Ionicons name="pulse" size={16} color="#6B7280" />
                  <Text style={styles.footerInfoText}>Data updated 2 minutes ago</Text>
                </View>
                
                <View style={styles.footerSeparator} />
                
                <View style={styles.footerInfoItem}>
                  <Ionicons name="calendar" size={16} color="#6B7280" />
                  <Text style={styles.footerInfoText}>
                    Report generated on {new Date().toLocaleDateString()}
                  </Text>
                </View>
              </View>
              
              <View style={styles.footerActions}>
                <TouchableOpacity
                  style={styles.footerActionButton}
                  onPress={() => {
                    Vibration.vibrate(50);
                    Alert.alert('Schedule Report', 'Set up automated report delivery');
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.footerActionText}>Schedule Report</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.primaryFooterButton}
                  onPress={handleClose}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#3B82F6', '#1E40AF'] as [string, string]}
                    style={styles.primaryFooterGradient}
                  >
                    <Text style={styles.primaryFooterText}>Done</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </BlurView>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 16,
  },
  headerIcon: {
    width: 64,
    height: 64,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 4,
  },
  headerActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  closeButton: {
    marginLeft: 8,
  },
  closeButtonBackground: {
    width: 36,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spaceInfoBar: {
    marginBottom: 20,
  },
  infoChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  infoChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  aiChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  liveIndicator: {
    width: 6,
    height: 6,
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  quickStat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
    borderRadius: 16,
  },
  quickStatLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  quickStatValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  contentGradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 0,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  footerContent: {
    padding: 20,
    gap: 16,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  footerInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerInfoText: {
    fontSize: 12,
    color: '#6B7280',
  },
  footerSeparator: {
    width: 1,
    height: 16,
    backgroundColor: '#D1D5DB',
  },
  footerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  footerActionButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  footerActionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  primaryFooterButton: {
    flex: 1,
    height: 44,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  primaryFooterGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryFooterText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});

export default AnalyticsModal;