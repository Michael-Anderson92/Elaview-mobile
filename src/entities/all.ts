// File: src/entities/all.ts
// Entity types for the Elaview application

export interface Property {
  id: string;
  name: string;
  type: string;
  description?: string;
  location?: {
    address?: string;
    city?: string;
  };
  owner_id: string;
  owner_email?: string;
  status: string;
}

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  created_at: string;
  read_at?: string;
  message_type: 'text' | 'file' | 'system';
}

export class PropertyService {
  static async update(id: string, data: Partial<Property>): Promise<void> {
    // Mock implementation - replace with actual API call
    console.log('Updating property:', id, data);
    return Promise.resolve();
  }
}

export class MessageService {
  static async create(data: any): Promise<Message> {
    // Mock implementation - replace with actual API call
    return Promise.resolve({
      id: '1',
      sender_id: data.sender_id,
      recipient_id: data.recipient_id,
      content: data.content,
      created_at: new Date().toISOString(),
      message_type: data.message_type || 'text',
    });
  }
}

export interface PropertyApproval {
  id: string;
  property_id: string;
  owner_id: string;
  submission_type: string;
  submitted_documents: string[];
  compliance_notes?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export class PropertyApprovalService {
  static async create(data: any): Promise<PropertyApproval> {
    // Mock implementation - replace with actual API call
    return Promise.resolve({
      id: '1',
      property_id: data.property_id,
      owner_id: data.owner_id,
      submission_type: data.submission_type,
      submitted_documents: data.submitted_documents || [],
      compliance_notes: data.compliance_notes,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }
}

export interface User {
  id: string;
  full_name: string;
  email: string;
}

export class UserService {
  static async me(): Promise<User> {
    // Mock implementation - replace with actual API call
    return Promise.resolve({
      id: '1',
      full_name: 'John Doe',
      email: 'john@example.com',
    });
  }
}

export interface AdvertisingArea {
  id: string;
  name: string;
  property_id: string;
  dimensions: string;
  type: string;
}

export class AdvertisingAreaService {
  static async create(data: any): Promise<AdvertisingArea> {
    // Mock implementation - replace with actual API call
    return Promise.resolve({
      id: '1',
      name: data.title || data.name,
      property_id: data.property_id,
      dimensions: `${data.dimensions?.width || 0}x${data.dimensions?.height || 0}`,
      type: data.type,
    });
  }

  static async update(id: string, data: any): Promise<void> {
    // Mock implementation - replace with actual API call
    console.log('Updating advertising area:', id, data);
    return Promise.resolve();
  }
}

export interface Booking {
  id: string;
  space_id: string;
  advertiser_id: string;
  owner_id: string;
  status: string;
  start_date: string;
  end_date: string;
  total_amount: number;
}

export class BookingService {
  static async create(data: any): Promise<Booking> {
    // Mock implementation - replace with actual API call
    return Promise.resolve({
      id: '1',
      space_id: data.area_id,
      advertiser_id: data.advertiser_id,
      owner_id: data.owner_id,
      status: data.status || 'draft',
      start_date: data.start_date,
      end_date: data.end_date,
      total_amount: data.total_amount,
    });
  }

  static async update(id: string, data: any): Promise<void> {
    // Mock implementation - replace with actual API call
    console.log('Updating booking:', id, data);
    return Promise.resolve();
  }

  static async filter(criteria: any): Promise<Booking[]> {
    // Mock implementation - replace with actual API call
    console.log('Filtering bookings with criteria:', criteria);
    return Promise.resolve([]);
  }
}

export interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  status: string;
  due_date: string;
  created_date: string;
  owner_id: string;
  advertiser_id: string;
}

export interface ChatMessage {
  id: string;
  content: string;
  sender_id: string;
  receiver_id: string;
  created_at: string;
}

export class ChatMessageService {
  static async create(data: any): Promise<ChatMessage> {
    // Mock implementation - replace with actual API call
    return Promise.resolve({
      id: '1',
      content: data.message,
      sender_id: data.user_id,
      receiver_id: 'system',
      created_at: new Date().toISOString(),
    });
  }
} 