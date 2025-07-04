// File: src/integrations/Core.ts
// Mock integration functions for development - replace with real implementations

import { Alert } from 'react-native';

// Mock file upload function
export const UploadFile = async ({ file }: { file: any }): Promise<{ file_url: string }> => {
  try {
    console.log('Mock UploadFile called with:', file);
    
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Return mock URL - replace with real upload logic
    const mockUrl = `https://mock-storage.elaview.com/uploads/${Date.now()}-${file.name || 'image.jpg'}`;
    
    return { file_url: mockUrl };
  } catch (error) {
    console.error('Mock upload error:', error);
    throw new Error('Upload failed - this is a mock implementation');
  }
};

// Mock email sending function
export const SendEmail = async (emailData: {
  to: string;
  subject: string;
  body: string;
  type?: string;
}): Promise<{ success: boolean; message_id?: string }> => {
  try {
    console.log('Mock SendEmail called with:', emailData);
    
    // Simulate email delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Show alert for development
    Alert.alert(
      'Email Sent (Mock)',
      `To: ${emailData.to}\nSubject: ${emailData.subject}\n\nThis is a mock email. Check console for details.`
    );
    
    return { 
      success: true, 
      message_id: `mock_${Date.now()}` 
    };
  } catch (error) {
    console.error('Mock email error:', error);
    throw new Error('Email failed - this is a mock implementation');
  }
};

// Export default for convenience
export default {
  UploadFile,
  SendEmail,
  InvokeLLM: async (params: any) => {
    // Mock implementation - replace with actual LLM integration
    console.log('Mock LLM call:', params);
    
    // Check if this is an autocomplete request (has response_json_schema with suggestions)
    if (params.response_json_schema && params.response_json_schema.properties?.suggestions) {
      // Handle autocomplete suggestions
      const prompt = params.prompt || '';
      const type = prompt.includes('location') ? 'location' : 
                   prompt.includes('company') ? 'company' : 
                   prompt.includes('brand') ? 'brand' : 'general';
      
      if (type === 'location') {
        return {
          suggestions: [
            { address: "123 Main St", city: "Los Angeles", state: "CA", country: "USA", latitude: 34.0522, longitude: -118.2437, type: "address" },
            { address: "456 Oak Ave", city: "New York", state: "NY", country: "USA", latitude: 40.7128, longitude: -74.0060, type: "address" },
            { address: "789 Pine Rd", city: "Chicago", state: "IL", country: "USA", latitude: 41.8781, longitude: -87.6298, type: "address" },
            { address: "321 Elm St", city: "Miami", state: "FL", country: "USA", latitude: 25.7617, longitude: -80.1918, type: "address" },
            { address: "654 Maple Dr", city: "Seattle", state: "WA", country: "USA", latitude: 47.6062, longitude: -122.3321, type: "address" }
          ]
        };
      } else if (type === 'company') {
        return {
          suggestions: [
            { name: "Apple Inc.", industry: "Technology", description: "Consumer electronics and software company" },
            { name: "Microsoft Corporation", industry: "Technology", description: "Software and cloud services" },
            { name: "Google LLC", industry: "Technology", description: "Internet services and advertising" },
            { name: "Amazon.com Inc.", industry: "E-commerce", description: "Online retail and cloud computing" },
            { name: "Tesla Inc.", industry: "Automotive", description: "Electric vehicles and clean energy" }
          ]
        };
      } else if (type === 'brand') {
        return {
          suggestions: [
            { name: "Nike", category: "Sports", description: "Athletic footwear and apparel" },
            { name: "Coca-Cola", category: "Beverages", description: "Soft drinks and refreshments" },
            { name: "McDonald's", category: "Fast Food", description: "Quick service restaurant chain" },
            { name: "Starbucks", category: "Coffee", description: "Coffeehouse chain and roastery" },
            { name: "Disney", category: "Entertainment", description: "Media and entertainment company" }
          ]
        };
      } else {
        return {
          suggestions: ["Suggestion 1", "Suggestion 2", "Suggestion 3", "Suggestion 4", "Suggestion 5"]
        };
      }
    }
    
    // Handle intent processing (ChatBot use case)
    const prompt = params.prompt || '';
    
    if (prompt.includes('dashboard')) {
      return {
        response: "I'll take you to your dashboard now.",
        function_call: {
          name: "navigate_to",
          arguments: { page: "Dashboard" }
        }
      };
    } else if (prompt.includes('property') || prompt.includes('building') || prompt.includes('list')) {
      return {
        response: "I'll help you list your property. Let me take you to the property creation page.",
        function_call: {
          name: "start_new_property",
          arguments: {}
        }
      };
    } else if (prompt.includes('campaign')) {
      return {
        response: "I'll help you create a new campaign. Let me take you to the campaign creation page.",
        function_call: {
          name: "start_new_campaign",
          arguments: {}
        }
      };
    } else if (prompt.includes('search') || prompt.includes('map')) {
      return {
        response: "I'll help you search the map for advertising spaces.",
        function_call: {
          name: "search_map",
          arguments: { query: "advertising spaces" }
        }
      };
    } else {
      return {
        response: "I'm here to help you with your advertising needs on Elaview. You can ask me about finding spaces, creating campaigns, managing listings, or pricing information."
      };
    }
  },
};