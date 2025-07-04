// File: src/entities/Message.ts
// Mobile-optimized Message entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface IMessage {
  id?: string;
  booking_id?: string;
  area_id?: string;
  property_id?: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: MessageType;
  is_read?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type MessageType = 
  | 'text'
  | 'document'
  | 'system'
  | 'booking_request'
  | 'booking_approval_request'
  | 'booking_acknowledged'
  | 'booking_approved'
  | 'booking_declined'
  | 'booking_acknowledgment'
  | 'booking_confirmed'
  | 'booking_cancelled'
  | 'campaign_start'
  | 'campaign_end'
  | 'payment_due'
  | 'payment_received'
  | 'invoice_created'
  | 'user_blocked'
  | 'user_unblocked'
  | 'campaign_change_request'
  | 'booking_change_approved'
  | 'booking_change_denied';

export interface MessageFilters {
  booking_id?: string;
  area_id?: string;
  property_id?: string;
  sender_id?: string;
  recipient_id?: string;
  message_type?: MessageType;
  is_read?: boolean;
  conversation_id?: string;
}

export interface CreateMessageData {
  booking_id?: string;
  area_id?: string;
  property_id?: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type?: MessageType;
}

export interface Conversation {
  id: string;
  participant_ids: string[];
  last_message?: IMessage;
  unread_count: number;
  updated_at: string;
}

export class Message implements IMessage {
  id?: string;
  booking_id?: string;
  area_id?: string;
  property_id?: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: MessageType;
  is_read?: boolean;
  created_at?: string;
  updated_at?: string;

  constructor(data: IMessage) {
    this.id = data.id;
    this.booking_id = data.booking_id;
    this.area_id = data.area_id;
    this.property_id = data.property_id;
    this.sender_id = data.sender_id;
    this.recipient_id = data.recipient_id;
    this.content = data.content;
    this.message_type = data.message_type || 'text';
    this.is_read = data.is_read || false;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreateMessageData): Promise<Message> {
    try {
      const messageData: IMessage = {
        ...data,
        message_type: data.message_type || 'text',
        is_read: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(messageData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create message: ${response.statusText}`);
      }

      const createdMessage = await response.json();
      
      // Cache message locally
      await Message.cacheMessage(createdMessage);
      
      return new Message(createdMessage);
    } catch (error) {
      console.error('Error creating message:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<Message | null> {
    try {
      // Try cache first
      const cached = await Message.getCachedMessage(id);
      if (cached) return cached;

      const response = await fetch(`/api/messages/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch message: ${response.statusText}`);
      }

      const messageData = await response.json();
      const message = new Message(messageData);
      
      // Cache the result
      await Message.cacheMessage(messageData);
      
      return message;
    } catch (error) {
      console.error('Error fetching message:', error);
      throw error;
    }
  }

  static async findAll(filters?: MessageFilters): Promise<Message[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/messages?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch messages: ${response.statusText}`);
      }

      const messagesData = await response.json();
      return messagesData.map((data: IMessage) => new Message(data));
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  }

  static async getConversation(userId1: string, userId2: string): Promise<Message[]> {
    try {
      const response = await fetch(`/api/conversations/${userId1}/${userId2}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch conversation: ${response.statusText}`);
      }

      const messagesData = await response.json();
      return messagesData.map((data: IMessage) => new Message(data));
    } catch (error) {
      console.error('Error fetching conversation:', error);
      throw error;
    }
  }

  static async getConversations(userId: string): Promise<Conversation[]> {
    try {
      const response = await fetch(`/api/users/${userId}/conversations`);
      if (!response.ok) {
        throw new Error(`Failed to fetch conversations: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching conversations:', error);
      throw error;
    }
  }

  static async findByBooking(bookingId: string): Promise<Message[]> {
    return Message.findAll({ booking_id: bookingId });
  }

  static async findByProperty(propertyId: string): Promise<Message[]> {
    return Message.findAll({ property_id: propertyId });
  }

  static async findUnreadForUser(userId: string): Promise<Message[]> {
    return Message.findAll({ recipient_id: userId, is_read: false });
  }

  // Instance methods
  async save(): Promise<Message> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/messages/${this.id}` : '/api/messages';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save message: ${response.statusText}`);
      }

      const savedMessage = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedMessage);
      
      // Cache the saved message
      await Message.cacheMessage(savedMessage);
      
      return this;
    } catch (error) {
      console.error('Error saving message:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete message without ID');
      }

      const response = await fetch(`/api/messages/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete message: ${response.statusText}`);
      }

      // Remove from cache
      await Message.removeCachedMessage(this.id);
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }

  async markAsRead(): Promise<Message> {
    if (this.is_read) return this;
    
    this.is_read = true;
    return this.save();
  }

  async markAsUnread(): Promise<Message> {
    if (!this.is_read) return this;
    
    this.is_read = false;
    return this.save();
  }

  // Static helper methods for system messages
  static async sendBookingRequest(bookingId: string, senderId: string, recipientId: string): Promise<Message> {
    return Message.create({
      booking_id: bookingId,
      sender_id: senderId,
      recipient_id: recipientId,
      content: 'New booking request submitted',
      message_type: 'booking_request'
    });
  }

  static async sendBookingApproved(bookingId: string, senderId: string, recipientId: string): Promise<Message> {
    return Message.create({
      booking_id: bookingId,
      sender_id: senderId,
      recipient_id: recipientId,
      content: 'Your booking has been approved',
      message_type: 'booking_approved'
    });
  }

  static async sendBookingDeclined(bookingId: string, senderId: string, recipientId: string, reason?: string): Promise<Message> {
    const content = reason ? `Your booking has been declined: ${reason}` : 'Your booking has been declined';
    return Message.create({
      booking_id: bookingId,
      sender_id: senderId,
      recipient_id: recipientId,
      content,
      message_type: 'booking_declined'
    });
  }

  static async sendPaymentDue(bookingId: string, senderId: string, recipientId: string, amount: number): Promise<Message> {
    return Message.create({
      booking_id: bookingId,
      sender_id: senderId,
      recipient_id: recipientId,
      content: `Payment of $${amount} is due for your booking`,
      message_type: 'payment_due'
    });
  }

  static async sendPaymentReceived(bookingId: string, senderId: string, recipientId: string, amount: number): Promise<Message> {
    return Message.create({
      booking_id: bookingId,
      sender_id: senderId,
      recipient_id: recipientId,
      content: `Payment of $${amount} has been received`,
      message_type: 'payment_received'
    });
  }

  // Validation methods
  static validate(data: Partial<IMessage>): string[] {
    const errors: string[] = [];

    if (!data.sender_id) errors.push('Sender ID is required');
    if (!data.recipient_id) errors.push('Recipient ID is required');
    if (!data.content || data.content.trim().length === 0) errors.push('Message content is required');
    
    if (data.sender_id === data.recipient_id) {
      errors.push('Sender and recipient cannot be the same');
    }

    return errors;
  }

  // Utility methods
  isSystemMessage(): boolean {
    return this.message_type !== 'text' && this.message_type !== 'document';
  }

  isBookingRelated(): boolean {
    return this.message_type.includes('booking_') || this.message_type.includes('campaign_');
  }

  isPaymentRelated(): boolean {
    return this.message_type.includes('payment_') || this.message_type.includes('invoice_');
  }

  getConversationId(): string {
    // Create consistent conversation ID regardless of sender/recipient order
    const ids = [this.sender_id, this.recipient_id].sort();
    return ids.join('_');
  }

  // Cache management
  private static async cacheMessage(message: IMessage): Promise<void> {
    try {
      if (message.id) {
        const key = `message_${message.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(message));
      }
    } catch (error) {
      console.error('Error caching message:', error);
    }
  }

  private static async getCachedMessage(id: string): Promise<Message | null> {
    try {
      const key = `message_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new Message(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached message:', error);
      return null;
    }
  }

  private static async removeCachedMessage(id: string): Promise<void> {
    try {
      const key = `message_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached message:', error);
    }
  }

  // Batch operations
  static async markMultipleAsRead(messageIds: string[]): Promise<void> {
    try {
      const response = await fetch('/api/messages/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message_ids: messageIds })
      });

      if (!response.ok) {
        throw new Error(`Failed to mark messages as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
      throw error;
    }
  }
}

export default Message;