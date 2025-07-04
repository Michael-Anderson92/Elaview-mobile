// File: src/navigation/types.ts
// Complete navigation type definitions for Elaview Mobile

// Navigation Types for Elaview Mobile

export type RootStackParamList = {
  Main: undefined;
  PropertyDetails: { propertyId: string };
  CampaignCreate: undefined;
  CreateProperty: undefined; // Added CreateProperty screen
  AreaSelection: { propertyId: string };
  Booking: { areaId: string; propertyId: string };
  Settings: undefined;
  Notifications: undefined;
  Auth: undefined;
  Help: undefined;
  BookingManagement: undefined;
  Invoices: undefined;
};

export type TabParamList = {
  Dashboard: undefined;
  Browse: undefined;
  Messages: undefined;
  Profile: undefined;
};

// Stack param lists for each tab
export type DashboardStackParamList = {
  DashboardHome: undefined;
  CampaignDetails: { campaignId: string };
  PropertyManagement: undefined;
};

export type BrowseStackParamList = {
  BrowseHome: undefined;
  FilterScreen: undefined;
  // PropertyDetails is handled by RootNavigator as modal
};

export type MessagesStackParamList = {
  MessagesHome: undefined;
  ConversationDetails: { conversationId: string };
  NewConversation: { recipientId?: string };
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  EditProfile: undefined;
  AccountSettings: undefined;
  PaymentMethods: undefined;
  NotificationSettings: undefined;
};

export type HelpStackParamList = {
  HelpHome: undefined;
  FAQ: undefined;
  GettingStarted: undefined;
  Tips: undefined;
  Advanced: undefined;
};

// Screen props types for type safety
import { StackScreenProps } from '@react-navigation/stack';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

export type RootStackScreenProps<Screen extends keyof RootStackParamList> =
  StackScreenProps<RootStackParamList, Screen>;

export type TabScreenProps<Screen extends keyof TabParamList> =
  BottomTabScreenProps<TabParamList, Screen>;

export type DashboardStackScreenProps<Screen extends keyof DashboardStackParamList> =
  StackScreenProps<DashboardStackParamList, Screen>;

export type BrowseStackScreenProps<Screen extends keyof BrowseStackParamList> =
  StackScreenProps<BrowseStackParamList, Screen>;

export type MessagesStackScreenProps<Screen extends keyof MessagesStackParamList> =
  StackScreenProps<MessagesStackParamList, Screen>;

export type ProfileStackScreenProps<Screen extends keyof ProfileStackParamList> =
  StackScreenProps<ProfileStackParamList, Screen>;

export type HelpStackScreenProps<Screen extends keyof HelpStackParamList> =
  StackScreenProps<HelpStackParamList, Screen>;