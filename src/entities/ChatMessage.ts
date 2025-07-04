// File: src/entities/ChatMessage.ts
// Mobile-optimized ChatMessage entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface IChatMessage {
  id?: string;
  user_id: string;
  message: string;
  response: string;
  intent?: string;
  actions_taken?: string[];
  session_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ChatMessageFilters {
  user_id?: string;
  session_id?: string;
  intent?: string;
  date_from?: string;
  date_to?: string;
}

export interface CreateChatMessageData {
  user_id: string;
  message: string;
  response: string;
  intent?: string;
  actions_taken?: string[];
  session_id?: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  started_at: string;
  ended_at?: string;
  message_count: number;
  last_activity: string;
  session_summary?: string;
}

export interface ChatAnalytics {
  total_messages: number;
  total_sessions: number;
  average_messages_per_session: number;
  common_intents: { intent: string; count: number }[];
  response_times: { average: number; median: number };
  user_satisfaction: number;
  popular_actions: { action: string; count: number }[];
}

export interface IntentAnalysis {
  intent: string;
  confidence: number;
  entities: { [key: string]: any };
  suggested_actions: string[];
}

export class ChatMessage implements IChatMessage {
  id?: string;
  user_id: string;
  message: string;
  response: string;
  intent?: string;
  actions_taken?: string[];
  session_id?: string;
  created_at?: string;
  updated_at?: string;

  constructor(data: IChatMessage) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.message = data.message;
    this.response = data.response;
    this.intent = data.intent;
    this.actions_taken = data.actions_taken || [];
    this.session_id = data.session_id;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreateChatMessageData): Promise<ChatMessage> {
    try {
      const messageData: IChatMessage = {
        ...data,
        actions_taken: data.actions_taken || [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await fetch('/api/chat-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(messageData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create chat message: ${response.statusText}`);
      }

      const createdMessage = await response.json();
      
      // Cache message locally
      await ChatMessage.cacheChatMessage(createdMessage);
      
      return new ChatMessage(createdMessage);
    } catch (error) {
      console.error('Error creating chat message:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<ChatMessage | null> {
    try {
      // Try cache first
      const cached = await ChatMessage.getCachedChatMessage(id);
      if (cached) return cached;

      const response = await fetch(`/api/chat-messages/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch chat message: ${response.statusText}`);
      }

      const messageData = await response.json();
      const message = new ChatMessage(messageData);
      
      // Cache the result
      await ChatMessage.cacheChatMessage(messageData);
      
      return message;
    } catch (error) {
      console.error('Error fetching chat message:', error);
      throw error;
    }
  }

  static async findAll(filters?: ChatMessageFilters): Promise<ChatMessage[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/chat-messages?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch chat messages: ${response.statusText}`);
      }

      const messagesData = await response.json();
      return messagesData.map((data: IChatMessage) => new ChatMessage(data));
    } catch (error) {
      console.error('Error fetching chat messages:', error);
      throw error;
    }
  }

  static async findByUser(userId: string): Promise<ChatMessage[]> {
    return ChatMessage.findAll({ user_id: userId });
  }

  static async findBySession(sessionId: string): Promise<ChatMessage[]> {
    return ChatMessage.findAll({ session_id: sessionId });
  }

  static async findByIntent(intent: string): Promise<ChatMessage[]> {
    return ChatMessage.findAll({ intent });
  }

  static async findRecent(userId: string, limit: number = 10): Promise<ChatMessage[]> {
    try {
      const response = await fetch(`/api/chat-messages/recent?user_id=${userId}&limit=${limit}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch recent chat messages: ${response.statusText}`);
      }

      const messagesData = await response.json();
      return messagesData.map((data: IChatMessage) => new ChatMessage(data));
    } catch (error) {
      console.error('Error fetching recent chat messages:', error);
      throw error;
    }
  }

  // Instance methods
  async save(): Promise<ChatMessage> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/chat-messages/${this.id}` : '/api/chat-messages';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save chat message: ${response.statusText}`);
      }

      const savedMessage = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedMessage);
      
      // Cache the saved message
      await ChatMessage.cacheChatMessage(savedMessage);
      
      return this;
    } catch (error) {
      console.error('Error saving chat message:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete chat message without ID');
      }

      const response = await fetch(`/api/chat-messages/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete chat message: ${response.statusText}`);
      }

      // Remove from cache
      await ChatMessage.removeCachedChatMessage(this.id);
    } catch (error) {
      console.error('Error deleting chat message:', error);
      throw error;
    }
  }

  // Intent and action management
  async updateIntent(newIntent: string): Promise<ChatMessage> {
    this.intent = newIntent;
    return this.save();
  }

  async addAction(action: string): Promise<ChatMessage> {
    if (!this.actions_taken) {
      this.actions_taken = [];
    }
    if (!this.actions_taken.includes(action)) {
      this.actions_taken.push(action);
      return this.save();
    }
    return this;
  }

  async removeAction(action: string): Promise<ChatMessage> {
    if (this.actions_taken) {
      this.actions_taken = this.actions_taken.filter(a => a !== action);
      return this.save();
    }
    return this;
  }

  // Session management
  static async createSession(userId: string): Promise<ChatSession> {
    try {
      const sessionData = {
        user_id: userId,
        started_at: new Date().toISOString()
      };

      const response = await fetch('/api/chat-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sessionData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create chat session: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating chat session:', error);
      throw error;
    }
  }

  static async getActiveSession(userId: string): Promise<ChatSession | null> {
    try {
      const response = await fetch(`/api/chat-sessions/active?user_id=${userId}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch active session: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching active session:', error);
      throw error;
    }
  }

  static async endSession(sessionId: string): Promise<ChatSession> {
    try {
      const response = await fetch(`/api/chat-sessions/${sessionId}/end`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error(`Failed to end chat session: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error ending chat session:', error);
      throw error;
    }
  }

  static async getUserSessions(userId: string): Promise<ChatSession[]> {
    try {
      const response = await fetch(`/api/chat-sessions?user_id=${userId}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch user sessions: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching user sessions:', error);
      throw error;
    }
  }

  // AI/NLP integration methods
  static async analyzeIntent(message: string): Promise<IntentAnalysis> {
    try {
      const response = await fetch('/api/chat/analyze-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      });

      if (!response.ok) {
        throw new Error(`Failed to analyze intent: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error analyzing intent:', error);
      throw error;
    }
  }

  static async generateResponse(message: string, context?: any): Promise<string> {
    try {
      const response = await fetch('/api/chat/generate-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, context })
      });

      if (!response.ok) {
        throw new Error(`Failed to generate response: ${response.statusText}`);
      }

      const data = await response.json();
      return data.response;
    } catch (error) {
      console.error('Error generating response:', error);
      throw error;
    }
  }

  static async processChatMessage(
    userId: string, 
    message: string, 
    sessionId?: string
  ): Promise<{ chatMessage: ChatMessage; actions: string[] }> {
    try {
      // Get or create session
      let currentSessionId = sessionId;
      if (!currentSessionId) {
        const activeSession = await ChatMessage.getActiveSession(userId);
        if (activeSession) {
          currentSessionId = activeSession.id;
        } else {
          const newSession = await ChatMessage.createSession(userId);
          currentSessionId = newSession.id;
        }
      }

      // Analyze intent
      const intentAnalysis = await ChatMessage.analyzeIntent(message);
      
      // Generate response
      const response = await ChatMessage.generateResponse(message, { 
        intent: intentAnalysis.intent,
        entities: intentAnalysis.entities 
      });

      // Create chat message
      const chatMessage = await ChatMessage.create({
        user_id: userId,
        message,
        response,
        intent: intentAnalysis.intent,
        actions_taken: intentAnalysis.suggested_actions,
        session_id: currentSessionId
      });

      return {
        chatMessage,
        actions: intentAnalysis.suggested_actions
      };
    } catch (error) {
      console.error('Error processing chat message:', error);
      throw error;
    }
  }

  // Analytics and reporting
  static async getAnalytics(userId?: string): Promise<ChatAnalytics> {
    try {
      const url = userId ? `/api/chat-messages/analytics?user_id=${userId}` : '/api/chat-messages/analytics';
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch chat analytics: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching chat analytics:', error);
      throw error;
    }
  }

  static async getCommonIntents(): Promise<{ intent: string; count: number; percentage: number }[]> {
    try {
      const response = await fetch('/api/chat-messages/intents/popular');
      if (!response.ok) {
        throw new Error(`Failed to fetch common intents: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching common intents:', error);
      throw error;
    }
  }

  static async getPopularActions(): Promise<{ action: string; count: number; success_rate: number }[]> {
    try {
      const response = await fetch('/api/chat-messages/actions/popular');
      if (!response.ok) {
        throw new Error(`Failed to fetch popular actions: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching popular actions:', error);
      throw error;
    }
  }

  // Validation methods
  static validate(data: Partial<IChatMessage>): string[] {
    const errors: string[] = [];

    if (!data.user_id) errors.push('User ID is required');
    if (!data.message || data.message.trim().length === 0) errors.push('Message is required');
    if (!data.response || data.response.trim().length === 0) errors.push('Response is required');

    if (data.message && data.message.length > 2000) {
      errors.push('Message cannot exceed 2000 characters');
    }

    if (data.response && data.response.length > 5000) {
      errors.push('Response cannot exceed 5000 characters');
    }

    return errors;
  }

  // Utility methods
  getWordCount(): { message: number; response: number } {
    return {
      message: this.message.split(/\s+/).length,
      response: this.response.split(/\s+/).length
    };
  }

  getCharacterCount(): { message: number; response: number } {
    return {
      message: this.message.length,
      response: this.response.length
    };
  }

  hasActions(): boolean {
    return !!(this.actions_taken && this.actions_taken.length > 0);
  }

  hasIntent(): boolean {
    return !!(this.intent && this.intent.trim().length > 0);
  }

  getFormattedTimestamp(): string {
    if (!this.created_at) return '';
    return new Date(this.created_at).toLocaleString();
  }

  isRecent(hours: number = 24): boolean {
    if (!this.created_at) return false;
    const messageTime = new Date(this.created_at);
    const cutoffTime = new Date(Date.now() - (hours * 60 * 60 * 1000));
    return messageTime > cutoffTime;
  }

  getIntentConfidence(): number {
    // This would normally come from your NLP service
    // For now, return a mock confidence based on intent presence
    return this.intent ? 0.85 : 0.0;
  }

  getSentiment(): 'positive' | 'neutral' | 'negative' {
    // Basic sentiment analysis based on message content
    // In a real app, this would use a proper sentiment analysis service
    const message = this.message.toLowerCase();
    const positiveWords = ['good', 'great', 'excellent', 'love', 'like', 'happy', 'thank'];
    const negativeWords = ['bad', 'terrible', 'hate', 'dislike', 'sad', 'angry', 'frustrated'];
    
    const positiveCount = positiveWords.filter(word => message.includes(word)).length;
    const negativeCount = negativeWords.filter(word => message.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  // Cache management
  private static async cacheChatMessage(message: IChatMessage): Promise<void> {
    try {
      if (message.id) {
        const key = `chat_message_${message.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(message));
      }
    } catch (error) {
      console.error('Error caching chat message:', error);
    }
  }

  private static async getCachedChatMessage(id: string): Promise<ChatMessage | null> {
    try {
      const key = `chat_message_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new ChatMessage(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached chat message:', error);
      return null;
    }
  }

  private static async removeCachedChatMessage(id: string): Promise<void> {
    try {
      const key = `chat_message_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached chat message:', error);
    }
  }

  // Static utility methods
  static getCommonIntentTypes(): string[] {
    return [
      'greeting',
      'question',
      'request_help',
      'book_space',
      'view_properties',
      'payment_inquiry',
      'technical_support',
      'complaint',
      'compliment',
      'goodbye'
    ];
  }

  static getCommonActionTypes(): string[] {
    return [
      'navigate_to_properties',
      'navigate_to_bookings',
      'navigate_to_campaigns',
      'open_contact_form',
      'show_pricing',
      'show_help_docs',
      'escalate_to_human',
      'collect_feedback',
      'schedule_demo',
      'download_resources'
    ];
  }

  // Conversation history management
  static async getConversationHistory(userId: string, sessionId?: string): Promise<ChatMessage[]> {
    try {
      let url = `/api/chat-messages/conversation?user_id=${userId}`;
      if (sessionId) {
        url += `&session_id=${sessionId}`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch conversation history: ${response.statusText}`);
      }

      const messagesData = await response.json();
      return messagesData.map((data: IChatMessage) => new ChatMessage(data));
    } catch (error) {
      console.error('Error fetching conversation history:', error);
      throw error;
    }
  }

  static async clearUserHistory(userId: string): Promise<void> {
    try {
      const response = await fetch(`/api/chat-messages/clear-history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId })
      });

      if (!response.ok) {
        throw new Error(`Failed to clear user history: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error clearing user history:', error);
      throw error;
    }
  }

  // Export/Import functionality
  static async exportUserChat(userId: string, format: 'json' | 'csv' = 'json'): Promise<string> {
    try {
      const response = await fetch(`/api/chat-messages/export?user_id=${userId}&format=${format}`);
      if (!response.ok) {
        throw new Error(`Failed to export chat: ${response.statusText}`);
      }

      return await response.text();
    } catch (error) {
      console.error('Error exporting chat:', error);
      throw error;
    }
  }
}

export default ChatMessage;