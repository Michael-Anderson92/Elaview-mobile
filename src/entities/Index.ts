// File: src/entities/index.ts
// Central export file for all mobile entities

// Import entity classes for default export
import Booking from './Booking';
import Message from './Message';
import ChatMessage from './ChatMessage';
import Invoice from './Invoice';
import PaymentReminder from './PaymentReminder';
import Campaign from './Campaign';
import Property from './Property';
import AdvertisingArea from './AdvertisingArea';

// Export all entity classes
export { default as Booking } from './Booking';
export { default as Message } from './Message';
export { default as ChatMessage } from './ChatMessage';
export { default as Invoice } from './Invoice';
export { default as PaymentReminder } from './PaymentReminder';
export { default as Campaign } from './Campaign';
export { default as Property } from './Property';
export { default as AdvertisingArea } from './AdvertisingArea';

// Export all interfaces for type checking
export type {
  IBooking,
  BookingStatus,
  PaymentStatus,
  BookingFilters,
  CreateBookingData
} from './Booking';

export type {
  IMessage,
  MessageType,
  MessageFilters,
  CreateMessageData,
  Conversation
} from './Message';

export type {
  IChatMessage,
  ChatMessageFilters,
  CreateChatMessageData,
  ChatSession,
  ChatAnalytics,
  IntentAnalysis
} from './ChatMessage';

export type {
  IInvoice,
  InvoiceStatus,
  PaymentMethod,
  InvoiceFilters,
  CreateInvoiceData,
  InvoiceWithDetails,
  InvoiceSummary
} from './Invoice';

export type {
  IPaymentReminder,
  ReminderType,
  PaymentReminderFilters,
  CreatePaymentReminderData,
  ReminderWithDetails,
  ReminderSummary
} from './PaymentReminder';

export type {
  ICampaign,
  CampaignStatus,
  ContentType,
  MediaDimensions,
  CampaignFilters,
  CreateCampaignData,
  CampaignSummary
} from './Campaign';

export type {
  IProperty,
  PropertyType,
  PropertyStatus,
  PropertyLocation,
  PropertyFilters,
  CreatePropertyData,
  PropertyWithAreas,
  PropertyAnalytics
} from './Property';

export type {
  IAdvertisingArea,
  AreaType,
  AreaStatus,
  AreaDimensions,
  AreaPricing,
  AreaAvailability,
  ContentRestrictions,
  AreaFilters,
  CreateAreaData,
  AreaWithProperty,
  AreaAnalytics
} from './AdvertisingArea';

// Note: User entity needs to be created separately
// as it wasn't included in the original schemas but is referenced throughout the app
// Example usage: export { default as User } from './User';

// Utility type for all entity types
export type EntityType = 
  | 'booking'
  | 'message'
  | 'chatMessage'
  | 'invoice'
  | 'paymentReminder'
  | 'campaign'
  | 'property'
  | 'advertisingArea';

// Common interfaces used across entities
export interface BaseEntity {
  id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface EntityFilters {
  [key: string]: any;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// Common validation result interface
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// API response interfaces
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ApiError {
  status: number;
  message: string;
  code?: string;
  details?: any;
}

// Cache management utilities
export class EntityCache {
  static async clearAll(): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const keys = await AsyncStorage.getAllKeys();
      const entityKeys = keys.filter(key => 
        key.startsWith('booking_') ||
        key.startsWith('message_') ||
        key.startsWith('chat_message_') ||
        key.startsWith('invoice_') ||
        key.startsWith('reminder_') ||
        key.startsWith('campaign_') ||
        key.startsWith('property_') ||
        key.startsWith('area_')
      );
      
      if (entityKeys.length > 0) {
        await AsyncStorage.multiRemove(entityKeys);
      }
    } catch (error) {
      console.error('Error clearing entity cache:', error);
    }
  }

  static async getCacheSize(): Promise<number> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const keys = await AsyncStorage.getAllKeys();
      const entityKeys = keys.filter(key => 
        key.startsWith('booking_') ||
        key.startsWith('message_') ||
        key.startsWith('chat_message_') ||
        key.startsWith('invoice_') ||
        key.startsWith('reminder_') ||
        key.startsWith('campaign_') ||
        key.startsWith('property_') ||
        key.startsWith('area_')
      );
      
      return entityKeys.length;
    } catch (error) {
      console.error('Error getting cache size:', error);
      return 0;
    }
  }

  static async clearEntityType(entityType: EntityType): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const keys = await AsyncStorage.getAllKeys();
      
      const prefixMap = {
        booking: 'booking_',
        message: 'message_',
        chatMessage: 'chat_message_',
        invoice: 'invoice_',
        paymentReminder: 'reminder_',
        campaign: 'campaign_',
        property: 'property_',
        advertisingArea: 'area_'
      };
      
      const prefix = prefixMap[entityType];
      if (prefix) {
        const entityKeys = keys.filter(key => key.startsWith(prefix));
        if (entityKeys.length > 0) {
          await AsyncStorage.multiRemove(entityKeys);
        }
      }
    } catch (error) {
      console.error(`Error clearing ${entityType} cache:`, error);
    }
  }
}

// Common entity operations
export class EntityOperations {
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static validatePhone(phone: string): boolean {
    const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
    return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
  }

  static validateUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  static formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency
    }).format(amount);
  }

  static formatDate(date: string | Date, format: 'short' | 'long' | 'relative' = 'short'): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    switch (format) {
      case 'long':
        return dateObj.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      case 'relative':
        const now = new Date();
        const diffMs = now.getTime() - dateObj.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        return `${Math.floor(diffDays / 30)} months ago`;
      default:
        return dateObj.toLocaleDateString('en-US');
    }
  }

  static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  static slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  static truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.substr(0, maxLength - 3) + '...';
  }

  static calculatePercentage(value: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  }

  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }
}

// Export default all entities for convenient importing
export default {
  Booking,
  Message,
  ChatMessage,
  Invoice,
  PaymentReminder,
  Campaign,
  Property,
  AdvertisingArea,
  EntityCache,
  EntityOperations
};