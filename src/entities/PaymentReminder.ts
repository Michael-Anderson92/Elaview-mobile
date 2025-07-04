// File: src/entities/PaymentReminder.ts
// Mobile-optimized PaymentReminder entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface IPaymentReminder {
  id?: string;
  invoice_id: string;
  booking_id?: string;
  recipient_id: string;
  sender_id: string;
  reminder_type: ReminderType;
  days_overdue?: number;
  amount_due: number;
  message?: string;
  is_read?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type ReminderType = 
  | 'due_soon'
  | 'overdue'
  | 'final_notice';

export interface PaymentReminderFilters {
  invoice_id?: string;
  booking_id?: string;
  recipient_id?: string;
  sender_id?: string;
  reminder_type?: ReminderType;
  is_read?: boolean;
  days_overdue?: number;
}

export interface CreatePaymentReminderData {
  invoice_id: string;
  booking_id?: string;
  recipient_id: string;
  sender_id: string;
  reminder_type: ReminderType;
  days_overdue?: number;
  amount_due: number;
  message?: string;
}

export interface ReminderWithDetails extends IPaymentReminder {
  invoice?: any; // Invoice
  booking?: any; // Booking
  recipient?: any; // User
  sender?: any; // User
}

export interface ReminderSummary {
  total_reminders: number;
  reminders_by_type: { [key in ReminderType]: number };
  total_amount_due: number;
  average_days_overdue: number;
  read_rate: number;
  response_rate: number;
}

export class PaymentReminder implements IPaymentReminder {
  id?: string;
  invoice_id: string;
  booking_id?: string;
  recipient_id: string;
  sender_id: string;
  reminder_type: ReminderType;
  days_overdue?: number;
  amount_due: number;
  message?: string;
  is_read?: boolean;
  created_at?: string;
  updated_at?: string;

  constructor(data: IPaymentReminder) {
    this.id = data.id;
    this.invoice_id = data.invoice_id;
    this.booking_id = data.booking_id;
    this.recipient_id = data.recipient_id;
    this.sender_id = data.sender_id;
    this.reminder_type = data.reminder_type;
    this.days_overdue = data.days_overdue || 0;
    this.amount_due = data.amount_due;
    this.message = data.message;
    this.is_read = data.is_read || false;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreatePaymentReminderData): Promise<PaymentReminder> {
    try {
      const reminderData: IPaymentReminder = {
        ...data,
        days_overdue: data.days_overdue || 0,
        is_read: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await fetch('/api/payment-reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reminderData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create payment reminder: ${response.statusText}`);
      }

      const createdReminder = await response.json();
      
      // Cache reminder locally
      await PaymentReminder.cacheReminder(createdReminder);
      
      return new PaymentReminder(createdReminder);
    } catch (error) {
      console.error('Error creating payment reminder:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<PaymentReminder | null> {
    try {
      // Try cache first
      const cached = await PaymentReminder.getCachedReminder(id);
      if (cached) return cached;

      const response = await fetch(`/api/payment-reminders/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch payment reminder: ${response.statusText}`);
      }

      const reminderData = await response.json();
      const reminder = new PaymentReminder(reminderData);
      
      // Cache the result
      await PaymentReminder.cacheReminder(reminderData);
      
      return reminder;
    } catch (error) {
      console.error('Error fetching payment reminder:', error);
      throw error;
    }
  }

  static async findAll(filters?: PaymentReminderFilters): Promise<PaymentReminder[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/payment-reminders?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch payment reminders: ${response.statusText}`);
      }

      const remindersData = await response.json();
      return remindersData.map((data: IPaymentReminder) => new PaymentReminder(data));
    } catch (error) {
      console.error('Error fetching payment reminders:', error);
      throw error;
    }
  }

  static async findByInvoice(invoiceId: string): Promise<PaymentReminder[]> {
    return PaymentReminder.findAll({ invoice_id: invoiceId });
  }

  static async findByBooking(bookingId: string): Promise<PaymentReminder[]> {
    return PaymentReminder.findAll({ booking_id: bookingId });
  }

  static async findByRecipient(recipientId: string): Promise<PaymentReminder[]> {
    return PaymentReminder.findAll({ recipient_id: recipientId });
  }

  static async findBySender(senderId: string): Promise<PaymentReminder[]> {
    return PaymentReminder.findAll({ sender_id: senderId });
  }

  static async findByType(reminderType: ReminderType): Promise<PaymentReminder[]> {
    return PaymentReminder.findAll({ reminder_type: reminderType });
  }

  static async findUnread(recipientId: string): Promise<PaymentReminder[]> {
    return PaymentReminder.findAll({ recipient_id: recipientId, is_read: false });
  }

  static async findOverdue(): Promise<PaymentReminder[]> {
    return PaymentReminder.findAll({ reminder_type: 'overdue' });
  }

  // Instance methods
  async save(): Promise<PaymentReminder> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/payment-reminders/${this.id}` : '/api/payment-reminders';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save payment reminder: ${response.statusText}`);
      }

      const savedReminder = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedReminder);
      
      // Cache the saved reminder
      await PaymentReminder.cacheReminder(savedReminder);
      
      return this;
    } catch (error) {
      console.error('Error saving payment reminder:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete payment reminder without ID');
      }

      const response = await fetch(`/api/payment-reminders/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete payment reminder: ${response.statusText}`);
      }

      // Remove from cache
      await PaymentReminder.removeCachedReminder(this.id);
    } catch (error) {
      console.error('Error deleting payment reminder:', error);
      throw error;
    }
  }

  async markAsRead(): Promise<PaymentReminder> {
    if (this.is_read) return this;
    
    this.is_read = true;
    return this.save();
  }

  async markAsUnread(): Promise<PaymentReminder> {
    if (!this.is_read) return this;
    
    this.is_read = false;
    return this.save();
  }

  // Static helper methods for creating specific reminder types
  static async createDueSoonReminder(
    invoiceId: string,
    recipientId: string,
    senderId: string,
    amountDue: number,
    daysUntilDue: number,
    bookingId?: string
  ): Promise<PaymentReminder> {
    const message = `Your payment of ${new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amountDue)} is due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}.`;

    return PaymentReminder.create({
      invoice_id: invoiceId,
      booking_id: bookingId,
      recipient_id: recipientId,
      sender_id: senderId,
      reminder_type: 'due_soon',
      amount_due: amountDue,
      message
    });
  }

  static async createOverdueReminder(
    invoiceId: string,
    recipientId: string,
    senderId: string,
    amountDue: number,
    daysOverdue: number,
    bookingId?: string
  ): Promise<PaymentReminder> {
    const message = `Your payment of ${new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amountDue)} is ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''} overdue. Please make payment immediately.`;

    return PaymentReminder.create({
      invoice_id: invoiceId,
      booking_id: bookingId,
      recipient_id: recipientId,
      sender_id: senderId,
      reminder_type: 'overdue',
      days_overdue: daysOverdue,
      amount_due: amountDue,
      message
    });
  }

  static async createFinalNoticeReminder(
    invoiceId: string,
    recipientId: string,
    senderId: string,
    amountDue: number,
    daysOverdue: number,
    bookingId?: string
  ): Promise<PaymentReminder> {
    const message = `FINAL NOTICE: Your payment of ${new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amountDue)} is ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''} overdue. Immediate payment is required to avoid further action.`;

    return PaymentReminder.create({
      invoice_id: invoiceId,
      booking_id: bookingId,
      recipient_id: recipientId,
      sender_id: senderId,
      reminder_type: 'final_notice',
      days_overdue: daysOverdue,
      amount_due: amountDue,
      message
    });
  }

  // Email and notification methods
  async sendEmail(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Reminder must have an ID to send email');
      }

      const response = await fetch(`/api/payment-reminders/${this.id}/send-email`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error(`Failed to send reminder email: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error sending reminder email:', error);
      throw error;
    }
  }

  async sendNotification(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Reminder must have an ID to send notification');
      }

      const response = await fetch(`/api/payment-reminders/${this.id}/send-notification`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error(`Failed to send reminder notification: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error sending reminder notification:', error);
      throw error;
    }
  }

  // Validation methods
  static validate(data: Partial<IPaymentReminder>): string[] {
    const errors: string[] = [];

    if (!data.invoice_id) errors.push('Invoice ID is required');
    if (!data.recipient_id) errors.push('Recipient ID is required');
    if (!data.sender_id) errors.push('Sender ID is required');
    if (!data.reminder_type) errors.push('Reminder type is required');
    if (!data.amount_due || data.amount_due <= 0) errors.push('Amount due must be greater than 0');

    if (data.sender_id === data.recipient_id) {
      errors.push('Sender and recipient cannot be the same');
    }

    if (data.days_overdue && data.days_overdue < 0) {
      errors.push('Days overdue cannot be negative');
    }

    return errors;
  }

  // Utility methods
  getFormattedAmount(): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(this.amount_due);
  }

  getDefaultMessage(): string {
    switch (this.reminder_type) {
      case 'due_soon':
        return `Your payment of ${this.getFormattedAmount()} is due soon. Please make payment by the due date.`;
      case 'overdue':
        return `Your payment of ${this.getFormattedAmount()} is ${this.days_overdue} day${this.days_overdue !== 1 ? 's' : ''} overdue. Please make payment immediately.`;
      case 'final_notice':
        return `FINAL NOTICE: Your payment of ${this.getFormattedAmount()} is ${this.days_overdue} day${this.days_overdue !== 1 ? 's' : ''} overdue. Immediate payment is required to avoid further action.`;
      default:
        return `Payment reminder for ${this.getFormattedAmount()}`;
    }
  }

  getMessage(): string {
    return this.message || this.getDefaultMessage();
  }

  getPriorityLevel(): 'low' | 'medium' | 'high' | 'urgent' {
    switch (this.reminder_type) {
      case 'due_soon':
        return 'low';
      case 'overdue':
        return this.days_overdue! > 7 ? 'high' : 'medium';
      case 'final_notice':
        return 'urgent';
      default:
        return 'medium';
    }
  }

  getPriorityColor(): string {
    const colors = {
      'low': '#10b981',
      'medium': '#f59e0b',
      'high': '#ef4444',
      'urgent': '#dc2626'
    };
    return colors[this.getPriorityLevel()];
  }

  getReminderTypeLabel(): string {
    const labels = {
      'due_soon': 'Due Soon',
      'overdue': 'Overdue',
      'final_notice': 'Final Notice'
    };
    return labels[this.reminder_type] || 'Unknown';
  }

  getReminderTypeColor(): string {
    const colors = {
      'due_soon': '#3b82f6',
      'overdue': '#f59e0b',
      'final_notice': '#dc2626'
    };
    return colors[this.reminder_type] || '#6b7280';
  }

  isUrgent(): boolean {
    return this.reminder_type === 'final_notice' || 
           (this.reminder_type === 'overdue' && this.days_overdue! > 7);
  }

  getDaysOverdueLabel(): string {
    if (!this.days_overdue || this.days_overdue <= 0) return '';
    return `${this.days_overdue} day${this.days_overdue !== 1 ? 's' : ''} overdue`;
  }

  // Cache management
  private static async cacheReminder(reminder: IPaymentReminder): Promise<void> {
    try {
      if (reminder.id) {
        const key = `reminder_${reminder.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(reminder));
      }
    } catch (error) {
      console.error('Error caching payment reminder:', error);
    }
  }

  private static async getCachedReminder(id: string): Promise<PaymentReminder | null> {
    try {
      const key = `reminder_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new PaymentReminder(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached payment reminder:', error);
      return null;
    }
  }

  private static async removeCachedReminder(id: string): Promise<void> {
    try {
      const key = `reminder_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached payment reminder:', error);
    }
  }

  // Static utility methods
  static getReminderTypes(): { value: ReminderType; label: string; color: string }[] {
    return [
      { value: 'due_soon', label: 'Due Soon', color: '#3b82f6' },
      { value: 'overdue', label: 'Overdue', color: '#f59e0b' },
      { value: 'final_notice', label: 'Final Notice', color: '#dc2626' }
    ];
  }

  static async getSummary(): Promise<ReminderSummary> {
    try {
      const response = await fetch('/api/payment-reminders/summary');
      if (!response.ok) {
        throw new Error(`Failed to fetch reminder summary: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching reminder summary:', error);
      throw error;
    }
  }

  // Batch operations
  static async markMultipleAsRead(reminderIds: string[]): Promise<void> {
    try {
      const response = await fetch('/api/payment-reminders/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminder_ids: reminderIds })
      });

      if (!response.ok) {
        throw new Error(`Failed to mark reminders as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking reminders as read:', error);
      throw error;
    }
  }

  static async sendBulkReminders(reminderIds: string[]): Promise<void> {
    try {
      const response = await fetch('/api/payment-reminders/send-bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminder_ids: reminderIds })
      });

      if (!response.ok) {
        throw new Error(`Failed to send bulk reminders: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error sending bulk reminders:', error);
      throw error;
    }
  }
}

export default PaymentReminder;