// File: src/screens/Help/HelpScreen.tsx
// Mobile Help Screen for Elaview - Complete help and onboarding experience

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius } from '../../constants/design';

const { width: screenWidth } = Dimensions.get('window');

interface Feature {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  gradient: string[];
  bgGradient: string[];
}

interface QuickAction {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

export default function HelpScreen() {
  const features: Feature[] = [
    {
      icon: 'map-outline',
      title: "Interactive Map Explorer",
      description: "Browse premium advertising spaces on our intelligent map. Filter by type, price, and location to discover the perfect spot for your next campaign.",
      gradient: [ElaviewColors.info, '#2563eb'],
      bgGradient: [`${ElaviewColors.info}15`, `${ElaviewColors.info}05`]
    },
    {
      icon: 'card-outline',
      title: "Seamless Booking Flow",
      description: "Book advertising spaces instantly with our streamlined process. Upload campaign materials, manage payments, and track everything in one place.",
      gradient: [ElaviewColors.success, '#059669'],
      bgGradient: [`${ElaviewColors.success}15`, `${ElaviewColors.success}05`]
    },
    {
      icon: 'chatbubble-outline',
      title: "Direct Communication Hub",
      description: "Chat directly with space owners in real-time. Share documents, discuss requirements, and coordinate your advertising campaigns effortlessly.",
      gradient: [ElaviewColors.primary, ElaviewColors.primaryLight],
      bgGradient: [`${ElaviewColors.primary}15`, `${ElaviewColors.primary}05`]
    },
    {
      icon: 'document-text-outline',
      title: "Smart Document Management",
      description: "Upload and share contracts, creative files, and permits securely. Keep all your campaign documents organized and accessible anywhere.",
      gradient: [ElaviewColors.warning, '#d97706'],
      bgGradient: [`${ElaviewColors.warning}15`, `${ElaviewColors.warning}05`]
    },
    {
      icon: 'people-outline',
      title: "Profile & Team Management",
      description: "Manage your advertiser profile, company information, and team preferences to streamline future bookings and communications.",
      gradient: [ElaviewColors.secondary, ElaviewColors.primary],
      bgGradient: [`${ElaviewColors.secondary}15`, `${ElaviewColors.secondary}05`]
    },
    {
      icon: 'flash-outline',
      title: "AI-Powered Assistant",
      description: "Get instant help from our intelligent AI chatbot. Ask questions, navigate the app, search for spaces, and get support 24/7.",
      gradient: [ElaviewColors.warning, ElaviewColors.error],
      bgGradient: [`${ElaviewColors.warning}15`, `${ElaviewColors.warning}05`]
    }
  ];

  const quickActions: QuickAction[] = [
    { icon: 'book-outline', title: "Getting Started Guide", description: "New to Elaview? Start here!" },
    { icon: 'help-circle-outline', title: "FAQ & Support", description: "Find answers to common questions" },
    { icon: 'bulb-outline', title: "Tips & Best Practices", description: "Maximize your campaign success" },
    { icon: 'rocket-outline', title: "Advanced Features", description: "Unlock powerful capabilities" }
  ];

  const handleFeaturePress = (featureTitle: string) => {
    Alert.alert(
      featureTitle,
      "Learn more about this feature in our detailed guides.",
      [{ text: "OK" }]
    );
  };

  const handleQuickActionPress = (actionTitle: string) => {
    Alert.alert(
      actionTitle,
      "This will navigate to the relevant help section.",
      [{ text: "OK" }]
    );
  };

  const handleTryAI = () => {
    Alert.alert(
      "AI Assistant",
      "The AI assistant is available throughout the app. Look for the chat icon in the bottom navigation or use the floating help button.",
      [{ text: "Got it!" }]
    );
  };

  const handleContactSupport = () => {
    Alert.alert(
      "Contact Support",
      "Would you like to contact our support team?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Email Support", onPress: () => console.log("Email support") },
        { text: "Live Chat", onPress: () => console.log("Live chat") }
      ]
    );
  };

  const renderFeatureCard = (feature: Feature, index: number) => (
    <TouchableOpacity
      key={index}
      style={styles.featureCard}
      onPress={() => handleFeaturePress(feature.title)}
      activeOpacity={0.8}
    >
      <BlurView intensity={20} style={styles.featureCardBlur}>
        <LinearGradient
          colors={feature.bgGradient as [string, string]}
          style={styles.featureHeader}
        >
          <LinearGradient
            colors={feature.gradient as [string, string]}
            style={styles.featureIcon}
          >
            <Ionicons name={feature.icon} size={24} color="white" />
          </LinearGradient>
          <Text style={styles.featureTitle}>{feature.title}</Text>
        </LinearGradient>
        
        <View style={styles.featureContent}>
          <Text style={styles.featureDescription}>{feature.description}</Text>
          <TouchableOpacity style={styles.learnMoreButton}>
            <Text style={styles.learnMoreText}>Learn More</Text>
            <Ionicons name="chevron-forward" size={16} color={ElaviewColors.primary} />
          </TouchableOpacity>
        </View>
      </BlurView>
    </TouchableOpacity>
  );

  const renderQuickAction = (action: QuickAction, index: number) => (
    <TouchableOpacity
      key={index}
      style={styles.quickActionButton}
      onPress={() => handleQuickActionPress(action.title)}
      activeOpacity={0.8}
    >
      <BlurView intensity={10} style={styles.quickActionBlur}>
        <Ionicons 
          name={action.icon} 
          size={28} 
          color={ElaviewColors.primary} 
          style={styles.quickActionIcon}
        />
        <Text style={styles.quickActionTitle}>{action.title}</Text>
        <Text style={styles.quickActionDescription}>{action.description}</Text>
      </BlurView>
    </TouchableOpacity>
  );

  const renderGettingStartedStep = (stepNumber: number, title: string, description: string, gradient: string[]) => (
    <View key={stepNumber} style={styles.stepContainer}>
      <LinearGradient
        colors={gradient as [string, string]}
        style={styles.stepIcon}
      >
        <Text style={styles.stepNumber}>{stepNumber}</Text>
      </LinearGradient>
      <Text style={styles.stepTitle}>{title}</Text>
      <Text style={styles.stepDescription}>{description}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.heroContainer}>
          <BlurView intensity={30} style={styles.heroBlur}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
              style={styles.heroIconContainer}
            >
              <Ionicons name="sparkles" size={32} color="white" />
            </LinearGradient>
            
            <Text style={styles.heroTitle}>Welcome to Elaview</Text>
            <Text style={styles.heroSubtitle}>
              Your premier marketplace for advertising spaces. Connect with space owners, 
              book premium locations, and manage your advertising campaigns all in one powerful platform.
            </Text>
            
            <View style={styles.statsContainer}>
              <View style={[styles.statBadge, { backgroundColor: `${ElaviewColors.success}20` }]}>
                <Ionicons name="star" size={16} color={ElaviewColors.success} />
                <Text style={[styles.statText, { color: ElaviewColors.success }]}>4.9/5 Rating</Text>
              </View>
              <View style={[styles.statBadge, { backgroundColor: `${ElaviewColors.info}20` }]}>
                <Ionicons name="people" size={16} color={ElaviewColors.info} />
                <Text style={[styles.statText, { color: ElaviewColors.info }]}>10K+ Users</Text>
              </View>
            </View>
          </BlurView>
        </View>

        {/* Features Grid */}
        <View style={styles.sectionContainer}>
          <View style={styles.featuresGrid}>
            {features.map((feature, index) => renderFeatureCard(feature, index))}
          </View>
        </View>

        {/* AI Assistant Spotlight */}
        <View style={styles.sectionContainer}>
          <BlurView intensity={20} style={styles.aiSpotlightCard}>
            <LinearGradient
              colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
              style={styles.aiIconContainer}
            >
              <Ionicons name="chatbubble" size={28} color="white" />
            </LinearGradient>
            
            <Text style={styles.aiTitle}>Meet Your AI Assistant</Text>
            <Text style={styles.aiDescription}>
              Need help navigating Elaview? Our intelligent AI assistant is here 24/7 to help you find spaces, 
              make bookings, answer questions, and guide you through every feature of our platform.
            </Text>
            
            <BlurView intensity={10} style={styles.aiExampleCard}>
              <Text style={styles.aiExampleText}>
                "Find me a billboard in Los Angeles under $10,000"
              </Text>
              <Text style={styles.aiExampleSubtext}>Try asking the chatbot in natural language!</Text>
            </BlurView>
            
            <TouchableOpacity style={styles.tryAiButton} onPress={handleTryAI}>
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
                style={styles.tryAiGradient}
              >
                <Text style={styles.tryAiText}>Try AI Assistant</Text>
                <Ionicons name="flash" size={18} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          </BlurView>
        </View>

        {/* Quick Actions */}
        <View style={styles.sectionContainer}>
          <BlurView intensity={20} style={styles.quickActionsCard}>
            <View style={styles.quickActionsHeader}>
              <LinearGradient
                colors={[ElaviewColors.primary, ElaviewColors.primaryLight]}
                style={styles.quickActionsIcon}
              >
                <Ionicons name="rocket" size={20} color="white" />
              </LinearGradient>
              <Text style={styles.quickActionsTitle}>Quick Start Actions</Text>
            </View>
            
            <View style={styles.quickActionsGrid}>
              {quickActions.map((action, index) => renderQuickAction(action, index))}
            </View>
          </BlurView>
        </View>

        {/* Getting Started Steps */}
        <View style={styles.sectionContainer}>
          <BlurView intensity={20} style={styles.stepsCard}>
            <View style={styles.stepsHeader}>
              <LinearGradient
                colors={[ElaviewColors.success, '#059669']}
                style={styles.stepsIcon}
              >
                <Ionicons name="book" size={20} color="white" />
              </LinearGradient>
              <Text style={styles.stepsTitle}>Getting Started in 3 Simple Steps</Text>
            </View>
            
            <View style={styles.stepsContainer}>
              {renderGettingStartedStep(
                1,
                "Explore & Discover",
                "Use our interactive map to explore thousands of available advertising spaces in your target locations. Filter by type, budget, and audience reach.",
                [ElaviewColors.primary, ElaviewColors.primaryLight]
              )}
              {renderGettingStartedStep(
                2,
                "Book & Customize",
                "Select your perfect space, choose campaign dates, upload your creative materials, and complete your booking with our secure payment system.",
                [ElaviewColors.success, '#059669']
              )}
              {renderGettingStartedStep(
                3,
                "Manage & Optimize",
                "Communicate with space owners, track campaign performance, manage multiple bookings, and optimize your advertising strategy from one dashboard.",
                [ElaviewColors.info, '#2563eb']
              )}
            </View>
          </BlurView>
        </View>

        {/* Support CTA */}
        <View style={styles.sectionContainer}>
          <BlurView intensity={20} style={styles.supportCard}>
            <Ionicons name="help-circle" size={48} color={ElaviewColors.info} style={styles.supportIcon} />
            <Text style={styles.supportTitle}>Need More Help?</Text>
            <Text style={styles.supportDescription}>
              Our support team is standing by to help you succeed. Get personalized assistance, troubleshooting, and expert advice.
            </Text>
            
            <View style={styles.supportButtonsContainer}>
              <TouchableOpacity style={styles.primarySupportButton} onPress={handleContactSupport}>
                <LinearGradient
                  colors={[ElaviewColors.info, '#2563eb']}
                  style={styles.primarySupportGradient}
                >
                  <Text style={styles.primarySupportText}>Contact Support</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.secondarySupportButton, { borderColor: ElaviewColors.info }]}>
                <Text style={[styles.secondarySupportText, { color: ElaviewColors.info }]}>Browse Knowledge Base</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.xl,
  },
  
  // Hero Section
  heroContainer: {
    marginTop: ElaviewSpacing.md,
    marginBottom: ElaviewSpacing.lg,
  },
  heroBlur: {
    borderRadius: ElaviewBorderRadius.xl,
    padding: ElaviewSpacing.xl,
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ElaviewSpacing.md,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  heroSubtitle: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: ElaviewSpacing.md,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  statText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Section Container
  sectionContainer: {
    marginBottom: ElaviewSpacing.lg,
  },

  // Features Grid
  featuresGrid: {
    gap: ElaviewSpacing.md,
  },
  featureCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  featureCardBlur: {
    overflow: 'hidden',
  },
  featureHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: `${ElaviewColors.border}50`,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: ElaviewBorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  featureContent: {
    padding: 20,
  },
  featureDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  learnMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  learnMoreText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },

  // AI Spotlight
  aiSpotlightCard: {
    borderRadius: ElaviewBorderRadius.xl,
    padding: ElaviewSpacing.xl,
    alignItems: 'center',
    overflow: 'hidden',
  },
  aiIconContainer: {
    width: 72,
    height: 72,
    borderRadius: ElaviewBorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ElaviewSpacing.md,
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  aiTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.primary,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.md,
  },
  aiDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.lg,
  },
  aiExampleCard: {
    borderRadius: ElaviewBorderRadius.md,
    padding: ElaviewSpacing.md,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}30`,
    overflow: 'hidden',
  },
  aiExampleText: {
    fontSize: 16,
    fontWeight: '600',
    color: ElaviewColors.primary,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.sm,
    fontFamily: 'monospace',
  },
  aiExampleSubtext: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
  },
  tryAiButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    shadowColor: ElaviewColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  tryAiGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: 12,
    gap: ElaviewSpacing.sm,
  },
  tryAiText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },

  // Quick Actions
  quickActionsCard: {
    borderRadius: ElaviewBorderRadius.xl,
    padding: 20,
    overflow: 'hidden',
  },
  quickActionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    justifyContent: 'center',
  },
  quickActionsIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionButton: {
    width: (screenWidth - 88) / 2,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}30`,
  },
  quickActionBlur: {
    padding: ElaviewSpacing.md,
    alignItems: 'center',
    overflow: 'hidden',
  },
  quickActionIcon: {
    marginBottom: 12,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: ElaviewSpacing.sm,
  },
  quickActionDescription: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },

  // Getting Started Steps
  stepsCard: {
    borderRadius: ElaviewBorderRadius.xl,
    padding: 20,
    overflow: 'hidden',
  },
  stepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: ElaviewSpacing.lg,
    justifyContent: 'center',
  },
  stepsIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  stepsContainer: {
    gap: ElaviewSpacing.lg,
  },
  stepContainer: {
    alignItems: 'center',
  },
  stepIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ElaviewSpacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  stepNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  stepDescription: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Support CTA
  supportCard: {
    borderRadius: ElaviewBorderRadius.xl,
    padding: ElaviewSpacing.xl,
    alignItems: 'center',
    overflow: 'hidden',
  },
  supportIcon: {
    marginBottom: ElaviewSpacing.md,
  },
  supportTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  supportDescription: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: ElaviewSpacing.lg,
  },
  supportButtonsContainer: {
    gap: 12,
    width: '100%',
  },
  primarySupportButton: {
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
    shadowColor: ElaviewColors.info,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  primarySupportGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  primarySupportText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  secondarySupportButton: {
    borderWidth: 1,
    borderRadius: ElaviewBorderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondarySupportText: {
    fontSize: 16,
    fontWeight: '600',
  },
});