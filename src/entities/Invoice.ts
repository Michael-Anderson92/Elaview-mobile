// File: src/entities/Invoice.ts
// Mobile-optimized Invoice entity with TypeScript interfaces and CRUD operations

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface IInvoice {
  id?: string;
  campaign_id: string;
  booking_id: string;
  invoice_number: string;
  advertiser_id: string;
  owner_id: string;
  amount: number;
  tax_amount?: number;
  currency: string;
  status: InvoiceStatus;
  payment_method?: PaymentMethod;
  due_date: string;
  paid_date?: string;
  payment_reference?: string;
  notes?: string;
  reminder_sent?: boolean;
  last_reminder_date?: string;
  created_at?: string;
  updated_at?: string;
}

export type InvoiceStatus = 
  | 'draft'
  | 'sent'
  | 'viewed'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export type PaymentMethod = 
  | 'bank_transfer'
  | 'check'
  | 'paypal'
  | 'stripe'
  | 'credit_card'
  | 'other'
  | 'test';

export interface InvoiceFilters {
  campaign_id?: string;
  booking_id?: string;
  advertiser_id?: string;
  owner_id?: string;
  status?: InvoiceStatus;
  payment_method?: PaymentMethod;
  due_date?: string;
  overdue?: boolean;
  currency?: string;
}

export interface CreateInvoiceData {
  campaign_id: string;
  booking_id: string;
  invoice_number: string;
  advertiser_id: string;
  owner_id: string;
  amount: number;
  tax_amount?: number;
  currency?: string;
  due_date: string;
  notes?: string;
}

export interface InvoiceWithDetails extends IInvoice {
  campaign?: any; // Campaign
  booking?: any; // Booking
  advertiser?: any; // User
  owner?: any; // User
}

export interface InvoiceSummary {
  total_amount: number;
  total_paid: number;
  total_overdue: number;
  total_pending: number;
  count_by_status: { [key in InvoiceStatus]: number };
  average_amount: number;
  average_days_to_pay: number;
}

export class Invoice implements IInvoice {
  id?: string;
  campaign_id: string;
  booking_id: string;
  invoice_number: string;
  advertiser_id: string;
  owner_id: string;
  amount: number;
  tax_amount?: number;
  currency: string;
  status: InvoiceStatus;
  payment_method?: PaymentMethod;
  due_date: string;
  paid_date?: string;
  payment_reference?: string;
  notes?: string;
  reminder_sent?: boolean;
  last_reminder_date?: string;
  created_at?: string;
  updated_at?: string;

  constructor(data: IInvoice) {
    this.id = data.id;
    this.campaign_id = data.campaign_id;
    this.booking_id = data.booking_id;
    this.invoice_number = data.invoice_number;
    this.advertiser_id = data.advertiser_id;
    this.owner_id = data.owner_id;
    this.amount = data.amount;
    this.tax_amount = data.tax_amount || 0;
    this.currency = data.currency || 'USD';
    this.status = data.status || 'draft';
    this.payment_method = data.payment_method;
    this.due_date = data.due_date;
    this.paid_date = data.paid_date;
    this.payment_reference = data.payment_reference;
    this.notes = data.notes;
    this.reminder_sent = data.reminder_sent || false;
    this.last_reminder_date = data.last_reminder_date;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Static methods for CRUD operations
  static async create(data: CreateInvoiceData): Promise<Invoice> {
    try {
      const invoiceData: IInvoice = {
        ...data,
        currency: data.currency || 'USD',
        tax_amount: data.tax_amount || 0,
        status: 'draft',
        reminder_sent: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create invoice: ${response.statusText}`);
      }

      const createdInvoice = await response.json();
      
      // Cache invoice locally
      await Invoice.cacheInvoice(createdInvoice);
      
      return new Invoice(createdInvoice);
    } catch (error) {
      console.error('Error creating invoice:', error);
      throw error;
    }
  }

  static async findById(id: string): Promise<Invoice | null> {
    try {
      // Try cache first
      const cached = await Invoice.getCachedInvoice(id);
      if (cached) return cached;

      const response = await fetch(`/api/invoices/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch invoice: ${response.statusText}`);
      }

      const invoiceData = await response.json();
      const invoice = new Invoice(invoiceData);
      
      // Cache the result
      await Invoice.cacheInvoice(invoiceData);
      
      return invoice;
    } catch (error) {
      console.error('Error fetching invoice:', error);
      throw error;
    }
  }

  static async findAll(filters?: InvoiceFilters): Promise<Invoice[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(`/api/invoices?${queryParams}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch invoices: ${response.statusText}`);
      }

      const invoicesData = await response.json();
      return invoicesData.map((data: IInvoice) => new Invoice(data));
    } catch (error) {
      console.error('Error fetching invoices:', error);
      throw error;
    }
  }

  static async findByCampaign(campaignId: string): Promise<Invoice[]> {
    return Invoice.findAll({ campaign_id: campaignId });
  }

  static async findByBooking(bookingId: string): Promise<Invoice[]> {
    return Invoice.findAll({ booking_id: bookingId });
  }

  static async findByAdvertiser(advertiserId: string): Promise<Invoice[]> {
    return Invoice.findAll({ advertiser_id: advertiserId });
  }

  static async findByOwner(ownerId: string): Promise<Invoice[]> {
    return Invoice.findAll({ owner_id: ownerId });
  }

  static async findByStatus(status: InvoiceStatus): Promise<Invoice[]> {
    return Invoice.findAll({ status });
  }

  static async findOverdue(): Promise<Invoice[]> {
    return Invoice.findAll({ overdue: true });
  }

  static async findPending(): Promise<Invoice[]> {
    const statuses: InvoiceStatus[] = ['sent', 'viewed'];
    const promises = statuses.map(status => Invoice.findByStatus(status));
    const results = await Promise.all(promises);
    return results.flat();
  }

  // Instance methods
  async save(): Promise<Invoice> {
    try {
      this.updated_at = new Date().toISOString();
      
      const method = this.id ? 'PUT' : 'POST';
      const url = this.id ? `/api/invoices/${this.id}` : '/api/invoices';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this)
      });

      if (!response.ok) {
        throw new Error(`Failed to save invoice: ${response.statusText}`);
      }

      const savedInvoice = await response.json();
      
      // Update instance with saved data
      Object.assign(this, savedInvoice);
      
      // Cache the saved invoice
      await Invoice.cacheInvoice(savedInvoice);
      
      return this;
    } catch (error) {
      console.error('Error saving invoice:', error);
      throw error;
    }
  }

  async delete(): Promise<void> {
    try {
      if (!this.id) {
        throw new Error('Cannot delete invoice without ID');
      }

      const response = await fetch(`/api/invoices/${this.id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete invoice: ${response.statusText}`);
      }

      // Remove from cache
      await Invoice.removeCachedInvoice(this.id);
    } catch (error) {
      console.error('Error deleting invoice:', error);
      throw error;
    }
  }

  // Status management
  async send(): Promise<Invoice> {
    if (this.status !== 'draft') {
      throw new Error('Only draft invoices can be sent');
    }
    
    this.status = 'sent';
    return this.save();
  }

  async markAsViewed(): Promise<Invoice> {
    if (this.status === 'sent') {
      this.status = 'viewed';
      return this.save();
    }
    return this;
  }

  async markAsPaid(paymentMethod: PaymentMethod, paymentReference?: string): Promise<Invoice> {
    if (['paid', 'cancelled'].includes(this.status)) {
      throw new Error('Cannot mark invoice as paid in current status');
    }
    
    this.status = 'paid';
    this.paid_date = new Date().toISOString();
    this.payment_method = paymentMethod;
    if (paymentReference) {
      this.payment_reference = paymentReference;
    }
    
    return this.save();
  }

  async markAsOverdue(): Promise<Invoice> {
    if (this.status === 'paid' || this.status === 'cancelled') {
      throw new Error('Cannot mark invoice as overdue in current status');
    }
    
    this.status = 'overdue';
    return this.save();
  }

  async cancel(): Promise<Invoice> {
    if (this.status === 'paid') {
      throw new Error('Cannot cancel paid invoice');
    }
    
    this.status = 'cancelled';
    return this.save();
  }

  // Payment management
  async processPayment(amount: number, paymentMethod: PaymentMethod, reference?: string): Promise<Invoice> {
    if (amount !== this.getTotalAmount()) {
      throw new Error('Payment amount does not match invoice total');
    }
    
    return this.markAsPaid(paymentMethod, reference);
  }

  // Reminder management
  async sendReminder(): Promise<Invoice> {
    try {
      if (!this.id) {
        throw new Error('Invoice must have an ID to send reminder');
      }

      const response = await fetch(`/api/invoices/${this.id}/reminder`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error(`Failed to send reminder: ${response.statusText}`);
      }

      this.reminder_sent = true;
      this.last_reminder_date = new Date().toISOString();
      
      return this.save();
    } catch (error) {
      console.error('Error sending reminder:', error);
      throw error;
    }
  }

  // Reporting and analytics
  async getSummary(): Promise<InvoiceSummary> {
    try {
      const response = await fetch('/api/invoices/summary');
      if (!response.ok) {
        throw new Error(`Failed to fetch invoice summary: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching invoice summary:', error);
      throw error;
    }
  }

  // Validation methods
  static validate(data: Partial<IInvoice>): string[] {
    const errors: string[] = [];

    if (!data.campaign_id) errors.push('Campaign ID is required');
    if (!data.booking_id) errors.push('Booking ID is required');
    if (!data.invoice_number || data.invoice_number.trim().length === 0) {
      errors.push('Invoice number is required');
    }
    if (!data.advertiser_id) errors.push('Advertiser ID is required');
    if (!data.owner_id) errors.push('Owner ID is required');
    if (!data.amount || data.amount <= 0) errors.push('Amount must be greater than 0');
    if (!data.due_date) errors.push('Due date is required');

    if (data.tax_amount && data.tax_amount < 0) {
      errors.push('Tax amount cannot be negative');
    }

    if (data.due_date && new Date(data.due_date) <= new Date()) {
      errors.push('Due date must be in the future');
    }

    return errors;
  }

  // Utility methods
  getTotalAmount(): number {
    return this.amount + (this.tax_amount || 0);
  }

  getFormattedAmount(): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: this.currency
    }).format(this.amount);
  }

  getFormattedTotalAmount(): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: this.currency
    }).format(this.getTotalAmount());
  }

  isOverdue(): boolean {
    const now = new Date();
    const dueDate = new Date(this.due_date);
    return now > dueDate && !this.isPaid();
  }

  isPaid(): boolean {
    return this.status === 'paid';
  }

  isPending(): boolean {
    return ['sent', 'viewed'].includes(this.status);
  }

  isDraft(): boolean {
    return this.status === 'draft';
  }

  getDaysUntilDue(): number {
    const now = new Date();
    const dueDate = new Date(this.due_date);
    const diffTime = dueDate.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getDaysOverdue(): number {
    if (!this.isOverdue()) return 0;
    const now = new Date();
    const dueDate = new Date(this.due_date);
    const diffTime = now.getTime() - dueDate.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getDaysToPay(): number {
    if (!this.paid_date) return 0;
    const createdDate = new Date(this.created_at || '');
    const paidDate = new Date(this.paid_date);
    const diffTime = paidDate.getTime() - createdDate.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getStatusColor(): string {
    const colors = {
      'draft': '#6b7280',
      'sent': '#3b82f6',
      'viewed': '#8b5cf6',
      'paid': '#10b981',
      'overdue': '#ef4444',
      'cancelled': '#6b7280'
    };
    return colors[this.status] || '#6b7280';
  }

  getStatusLabel(): string {
    const labels = {
      'draft': 'Draft',
      'sent': 'Sent',
      'viewed': 'Viewed',
      'paid': 'Paid',
      'overdue': 'Overdue',
      'cancelled': 'Cancelled'
    };
    return labels[this.status] || 'Unknown';
  }

  getPaymentMethodLabel(): string {
    if (!this.payment_method) return 'Not specified';
    
    const labels = {
      'bank_transfer': 'Bank Transfer',
      'check': 'Check',
      'paypal': 'PayPal',
      'stripe': 'Stripe',
      'credit_card': 'Credit Card',
      'other': 'Other',
      'test': 'Test Payment'
    };
    return labels[this.payment_method] || 'Unknown';
  }

  // Cache management
  private static async cacheInvoice(invoice: IInvoice): Promise<void> {
    try {
      if (invoice.id) {
        const key = `invoice_${invoice.id}`;
        await AsyncStorage.setItem(key, JSON.stringify(invoice));
      }
    } catch (error) {
      console.error('Error caching invoice:', error);
    }
  }

  private static async getCachedInvoice(id: string): Promise<Invoice | null> {
    try {
      const key = `invoice_${id}`;
      const cached = await AsyncStorage.getItem(key);
      return cached ? new Invoice(JSON.parse(cached)) : null;
    } catch (error) {
      console.error('Error getting cached invoice:', error);
      return null;
    }
  }

  private static async removeCachedInvoice(id: string): Promise<void> {
    try {
      const key = `invoice_${id}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing cached invoice:', error);
    }
  }

  // Static utility methods
  static generateInvoiceNumber(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    return `INV-${timestamp}-${random}`.toUpperCase();
  }

  static getPaymentMethods(): { value: PaymentMethod; label: string }[] {
    return [
      { value: 'bank_transfer', label: 'Bank Transfer' },
      { value: 'check', label: 'Check' },
      { value: 'paypal', label: 'PayPal' },
      { value: 'stripe', label: 'Stripe' },
      { value: 'credit_card', label: 'Credit Card' },
      { value: 'other', label: 'Other' },
      { value: 'test', label: 'Test Payment' }
    ];
  }

  static getStatusOptions(): { value: InvoiceStatus; label: string; color: string }[] {
    return [
      { value: 'draft', label: 'Draft', color: '#6b7280' },
      { value: 'sent', label: 'Sent', color: '#3b82f6' },
      { value: 'viewed', label: 'Viewed', color: '#8b5cf6' },
      { value: 'paid', label: 'Paid', color: '#10b981' },
      { value: 'overdue', label: 'Overdue', color: '#ef4444' },
      { value: 'cancelled', label: 'Cancelled', color: '#6b7280' }
    ];
  }
}

export default Invoice;