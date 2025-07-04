// File: src/components/ChatBot.tsx
// Mobile-optimized chat assistant with natural language processing and navigation

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
  Vibration,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { ElaviewColors, ElaviewGradients, ElaviewSpacing, ElaviewBorderRadius, ElaviewShadows } from '../constants/design';
import { Property, AdvertisingArea, Booking, UserService, ChatMessageService, ChatMessage } from '../entities/all';
import Core from '../integrations/Core';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface Message {
  id: string | number;
  type: 'user' | 'bot';
  content: string;
  timestamp: Date;
  quickActions?: QuickAction[];
}

interface QuickAction {
  text: string;
  action: string;
  params?: any;
}

interface IntentResponse {
  response: string;
  function_call?: {
    name: string;
    arguments: any;
  };
  quick_actions?: QuickAction[];
}

export default function ChatBot() {
  const navigation = useNavigation<any>();
  
  // State management
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).substring(7));
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [conversationContext, setConversationContext] = useState<any[]>([]);

  // Animation values
  const slideAnimation = useRef(new Animated.Value(screenHeight)).current;
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  // Refs
  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    loadUser();
    startPulseAnimation();
  }, []);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      addWelcomeMessage();
      animateIn();
    } else if (isOpen) {
      animateIn();
    } else {
      animateOut();
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const animateIn = () => {
    Animated.parallel([
      Animated.spring(slideAnimation, {
        toValue: 0,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnimation, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateOut = () => {
    Animated.parallel([
      Animated.timing(slideAnimation, {
        toValue: screenHeight,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnimation, {
        toValue: 0.9,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const loadUser = async () => {
    try {
      const user = await UserService.me();
      setCurrentUser(user);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const addWelcomeMessage = () => {
    const welcomeMessage: Message = {
      id: 'welcome',
      type: 'bot',
      content: `✨ Hi${currentUser ? ` ${currentUser.first_name}` : ''}! I'm your Elaview marketing assistant. I can help you with:`,
      timestamp: new Date(),
      quickActions: [
        { text: "🎯 Find advertising spaces", action: "search_spaces" },
        { text: "📅 Book a campaign", action: "booking_help" },
        { text: "📊 Manage my listings", action: "view_listings" },
        { text: "💰 Check pricing", action: "pricing_help" },
        { text: "🧪 Run system test", action: "run_test" }
      ]
    };
    setMessages([welcomeMessage]);
  };

  const handleQuickAction = async (action: string, params?: any) => {
    // Add haptic feedback
    Vibration.vibrate(50);
    
    const actionMessages: { [key: string]: string } = {
      search_spaces: "Help me find the best advertising spaces for my campaign",
      booking_help: "I need help booking an advertising space",
      view_listings: "Show me my current listings and performance",
      pricing_help: "Explain how pricing works on Elaview",
      run_test: "Run a comprehensive system test",
      navigate: `Navigate to ${params?.page || 'a page'}`
    };

    const message = actionMessages[action];
    if (message) {
      await handleSendMessage(message);
    }
  };

  const processUserIntent = async (message: string): Promise<IntentResponse> => {
    try {
      const contextHistory = conversationContext.slice(-5);
      
      const prompt = `
        You are an expert marketing assistant for Elaview, an advertising space marketplace platform.
        Your goal is to be helpful and take action for the user when possible.
        
        You have access to a set of tools to perform actions. If the user's request can be fulfilled by a tool,
        you MUST respond with a JSON object containing a 'function_call' field.
        The 'response' field should be a conversational message to the user about the action being taken.

        AVAILABLE TOOLS:
        - "navigate_to": Navigates to a specific page.
          - parameters: { "page": "PageName" } 
          - Valid PageNames: Dashboard, Map, Messages, Invoices, Profile, CreateProperty, CreateCampaign, Admin
        - "start_new_property": Navigates the user to the property creation flow.
          - parameters: {}
        - "start_new_campaign": Navigates the user to the campaign creation flow.
          - parameters: { "name": "Optional Campaign Name" }
        - "search_map": Navigates to the map page with a search query.
          - parameters: { "query": "City, address, or keyword" }

        CURRENT CONTEXT:
        - User message: "${message}"
        - Conversation history: ${JSON.stringify(contextHistory)}
        
        ANALYSIS & RESPONSE:
        1. Analyze the user's message to understand their intent.
        2. If the intent matches one of the available tools, format your response as a JSON object with 'response' and 'function_call'.
        3. If no tool is appropriate, provide a helpful, conversational text response in the 'response' field and omit 'function_call'.
        4. For example, if the user says "Take me to my dashboard", you should call "navigate_to" with page "Dashboard".
        5. If the user says "I want to list my building", you should call "start_new_property".
        6. If the user asks something off-topic like "What's the weather like?", politely redirect them to Elaview topics.
      `;

      const response = await Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            response: { type: "string" },
            function_call: {
              type: "object",
              properties: {
                name: { type: "string" },
                arguments: { type: "object" }
              },
              required: ["name", "arguments"]
            },
            quick_actions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  text: { type: "string" },
                  action: { type: "string" },
                  params: { type: "object", additionalProperties: true }
                },
                required: ["text", "action"]
              }
            }
          },
          required: ["response"]
        }
      }) as IntentResponse;

      setConversationContext(prev => [...prev, { user: message, bot: response.response }]);
      return response;
    } catch (error) {
      console.error('Error processing intent:', error);
      return {
        response: "I'm having trouble processing that request. Could you try rephrasing it? I'm here to help with advertising spaces, campaigns, and bookings on Elaview.",
        quick_actions: [
          { text: "🎯 Find advertising spaces", action: "search_spaces" },
          { text: "📅 Help with booking", action: "booking_help" }
        ]
      };
    }
  };

  const executeFunction = (name: string, args: any): string => {
    switch (name) {
      case 'navigate_to':
        if (args.page) {
          navigation.navigate(args.page as any);
          return `Taking you to ${args.page} now.`;
        }
        return "I can't navigate without a page name.";
      case 'start_new_property':
        navigation.navigate('CreateProperty' as any);
        return "Let's get your new property listed. I've taken you to the creation page.";
      case 'start_new_campaign':
        navigation.navigate('CreateCampaign' as any, args.name ? { name: args.name } : undefined);
        return `Starting a new campaign${args.name ? ` called "${args.name}"` : ''}. Let's get started.`;
      case 'search_map':
        if (args.query) {
          navigation.navigate('Map' as any, { search: args.query });
          return `Searching the map for "${args.query}" for you.`;
        }
        return "What would you like me to search for on the map?";
      default:
        return `I'm not familiar with the action: ${name}.`;
    }
  };

  const handleSendMessage = async (messageText: string = inputMessage) => {
    if (!messageText.trim()) return;

    // Add haptic feedback
    Vibration.vibrate(50);

    const userMessage: Message = {
      id: Date.now(),
      type: 'user',
      content: messageText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const intentData = await processUserIntent(messageText);
      let responseContent = intentData.response;

      if (intentData.function_call) {
        const functionResult = executeFunction(intentData.function_call.name, intentData.function_call.arguments);
        console.log("Function executed:", intentData.function_call.name, "Result:", functionResult);
      }
      
      const botMessage: Message = {
        id: Date.now() + 1,
        type: 'bot',
        content: responseContent,
        timestamp: new Date(),
        quickActions: intentData.quick_actions || []
      };

      setMessages(prev => [...prev, botMessage]);

      // Save to database
      if (currentUser) {
        await ChatMessageService.create({
          user_id: currentUser.id,
          message: messageText,
          response: responseContent,
          session_id: sessionId,
          actions_taken: intentData.function_call ? [intentData.function_call.name] : []
        });
      }

    } catch (error) {
      console.error('Error handling message:', error);
      const errorMessage: Message = {
        id: Date.now() + 1,
        type: 'bot',
        content: "I'm experiencing some technical difficulties. Please try again in a moment! In the meantime, you can navigate directly using the menu.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    }

    setIsTyping(false);
  };

  const toggleChat = () => {
    Vibration.vibrate(50);
    setIsOpen(!isOpen);
  };

  const renderMessage = (message: Message) => (
    <View
      key={message.id}
      style={[
        styles.messageContainer,
        message.type === 'user' ? styles.userMessageContainer : styles.botMessageContainer
      ]}
    >
      <View style={[
        styles.messageContent,
        message.type === 'user' ? styles.userMessage : styles.botMessage
      ]}>
        <View style={styles.messageHeader}>
          <View style={[
            styles.avatar,
            message.type === 'user' ? styles.userAvatar : styles.botAvatar
          ]}>
            <LinearGradient
              colors={message.type === 'user' ? ['#3b82f6', '#06b6d4'] as [string, string] : ElaviewGradients.primary as [string, string]}
              style={styles.avatarGradient}
            >
              <Ionicons 
                name={message.type === 'user' ? "person" : "chatbubble-ellipses"} 
                size={16} 
                color="white" 
              />
            </LinearGradient>
          </View>
        </View>
        
        <View style={[
          styles.messageBubble,
          message.type === 'user' ? styles.userBubble : styles.botBubble
        ]}>
          <Text style={[
            styles.messageText,
            message.type === 'user' ? styles.userMessageText : styles.botMessageText
          ]}>
            {message.content}
          </Text>
          
          <Text style={[
            styles.timestamp,
            message.type === 'user' ? styles.userTimestamp : styles.botTimestamp
          ]}>
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>

      {/* Quick Actions */}
      {message.quickActions && message.quickActions.length > 0 && (
        <View style={styles.quickActionsContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActionsContent}
          >
            {message.quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={styles.quickActionButton}
                onPress={() => handleQuickAction(action.action, action.params)}
                activeOpacity={0.8}
              >
                <BlurView intensity={95} style={styles.quickActionBlur}>
                  <Text style={styles.quickActionText}>{action.text}</Text>
                </BlurView>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );

  const renderTypingIndicator = () => (
    <View style={styles.typingContainer}>
      <View style={styles.typingAvatar}>
        <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.avatarGradient}>
          <Ionicons name="chatbubble-ellipses" size={16} color="white" />
        </LinearGradient>
      </View>
      <BlurView intensity={95} style={styles.typingBubble}>
        <View style={styles.typingDotsContainer}>
          <View style={styles.typingDot} />
          <View style={styles.typingDot} />
          <View style={styles.typingDot} />
        </View>
      </BlurView>
    </View>
  );

  return (
    <>
      {/* Floating Chat Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={toggleChat}
        activeOpacity={0.8}
      >
        <Animated.View style={{ transform: [{ scale: pulseAnimation }] }}>
          <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.floatingButtonGradient}>
            <Ionicons 
              name={isOpen ? "close" : "chatbubble-ellipses"} 
              size={28} 
              color="white" 
            />
            <View style={styles.onlineIndicator} />
          </LinearGradient>
        </Animated.View>
      </TouchableOpacity>

      {/* Chat Modal */}
      <Modal
        visible={isOpen}
        animationType="none"
        transparent
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <Animated.View 
            style={[
              styles.chatContainer,
              {
                transform: [
                  { translateY: slideAnimation },
                  { scale: scaleAnimation }
                ]
              }
            ]}
          >
            <SafeAreaView style={styles.chatContent}>
              
              {/* Header */}
              <BlurView intensity={95} style={styles.header}>
                <View style={styles.headerContent}>
                  <View style={styles.headerInfo}>
                    <LinearGradient colors={ElaviewGradients.primary as [string, string]} style={styles.headerIcon}>
                      <Ionicons name="chatbubble-ellipses" size={20} color="white" />
                    </LinearGradient>
                    <View style={styles.headerText}>
                      <Text style={styles.headerTitle}>Elaview Assistant</Text>
                      <View style={styles.statusContainer}>
                        <View style={styles.statusDot} />
                        <Text style={styles.statusText}>Online</Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity onPress={toggleChat} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={ElaviewColors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </BlurView>

              {/* Messages */}
              <KeyboardAvoidingView 
                style={styles.messagesContainer}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              >
                <ScrollView
                  ref={scrollViewRef}
                  style={styles.messagesScrollView}
                  contentContainerStyle={styles.messagesContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {messages.map(renderMessage)}
                  {isTyping && renderTypingIndicator()}
                </ScrollView>

                {/* Input Area */}
                <BlurView intensity={95} style={styles.inputContainer}>
                  <View style={styles.inputContent}>
                    <TextInput
                      ref={inputRef}
                      style={styles.textInput}
                      value={inputMessage}
                      onChangeText={setInputMessage}
                      placeholder="Ask me anything about advertising..."
                      placeholderTextColor={ElaviewColors.textLight}
                      multiline
                      editable={!isTyping}
                    />
                    <TouchableOpacity
                      style={[
                        styles.sendButton,
                        (!inputMessage.trim() || isTyping) && styles.sendButtonDisabled
                      ]}
                      onPress={() => handleSendMessage()}
                      disabled={!inputMessage.trim() || isTyping}
                      activeOpacity={0.8}
                    >
                      <LinearGradient 
                        colors={(!inputMessage.trim() || isTyping) ? 
                          [ElaviewColors.textLight, ElaviewColors.textLight] as [string, string] : 
                          ElaviewGradients.primary as [string, string]
                        } 
                        style={styles.sendButtonGradient}
                      >
                        <Ionicons name="send" size={20} color="white" />
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.inputFooter}>
                    <Ionicons name="sparkles" size={12} color={ElaviewColors.textLight} />
                    <Text style={styles.inputFooterText}>Powered by Elaview AI</Text>
                  </View>
                </BlurView>
              </KeyboardAvoidingView>

            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  floatingButton: {
    position: 'absolute',
    bottom: ElaviewSpacing.xl,
    right: ElaviewSpacing.md,
    zIndex: 1000,
  },
  floatingButtonGradient: {
    width: 64,
    height: 64,
    borderRadius: ElaviewBorderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    ...ElaviewShadows.large,
  },
  onlineIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 12,
    height: 12,
    backgroundColor: ElaviewColors.success,
    borderRadius: ElaviewBorderRadius.full,
    borderWidth: 2,
    borderColor: 'white',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  chatContainer: {
    flex: 1,
    marginTop: ElaviewSpacing.xxl,
    backgroundColor: ElaviewColors.background,
    borderTopLeftRadius: ElaviewBorderRadius.xl,
    borderTopRightRadius: ElaviewBorderRadius.xl,
    overflow: 'hidden',
  },
  chatContent: {
    flex: 1,
  },
  header: {
    paddingHorizontal: ElaviewSpacing.lg,
    paddingVertical: ElaviewSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ElaviewSpacing.md,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginBottom: ElaviewSpacing.xs,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    backgroundColor: ElaviewColors.success,
    borderRadius: ElaviewBorderRadius.full,
    marginRight: ElaviewSpacing.xs,
  },
  statusText: {
    fontSize: 12,
    color: ElaviewColors.success,
    fontWeight: '600',
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: ElaviewBorderRadius.md,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesScrollView: {
    flex: 1,
  },
  messagesContent: {
    padding: ElaviewSpacing.lg,
    paddingBottom: ElaviewSpacing.xl,
  },
  messageContainer: {
    marginBottom: ElaviewSpacing.lg,
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  botMessageContainer: {
    alignItems: 'flex-start',
  },
  messageContent: {
    maxWidth: '85%',
  },
  userMessage: {
    backgroundColor: ElaviewColors.primary,
    borderRadius: ElaviewBorderRadius.lg,
    borderBottomRightRadius: ElaviewBorderRadius.sm,
    padding: ElaviewSpacing.md,
    ...ElaviewShadows.small,
  },
  botMessage: {
    backgroundColor: ElaviewColors.surface,
    borderRadius: ElaviewBorderRadius.lg,
    borderBottomLeftRadius: ElaviewBorderRadius.sm,
    padding: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    ...ElaviewShadows.small,
  },
  messageHeader: {
    marginBottom: ElaviewSpacing.sm,
  },
  avatar: {
    alignSelf: 'flex-start',
  },
  userAvatar: {
    alignSelf: 'flex-end',
  },
  botAvatar: {
    alignSelf: 'flex-start',
  },
  avatarGradient: {
    width: 32,
    height: 32,
    borderRadius: ElaviewBorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...ElaviewShadows.small,
  },
  messageBubble: {
    borderRadius: ElaviewBorderRadius.lg,
    padding: ElaviewSpacing.md,
    ...ElaviewShadows.small,
  },
  userBubble: {
    backgroundColor: ElaviewColors.primary,
    borderBottomRightRadius: ElaviewBorderRadius.sm,
  },
  botBubble: {
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
    borderBottomLeftRadius: ElaviewBorderRadius.sm,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: ElaviewSpacing.sm,
  },
  userMessageText: {
    color: 'white',
  },
  botMessageText: {
    color: ElaviewColors.text,
  },
  timestamp: {
    fontSize: 12,
    textAlign: 'right',
  },
  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  botTimestamp: {
    color: ElaviewColors.textLight,
  },
  quickActionsContainer: {
    marginTop: ElaviewSpacing.md,
    marginLeft: 40, // Align with message content
  },
  quickActionsContent: {
    paddingRight: ElaviewSpacing.lg,
  },
  quickActionButton: {
    marginRight: ElaviewSpacing.sm,
    borderRadius: ElaviewBorderRadius.md,
    overflow: 'hidden',
  },
  quickActionBlur: {
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.sm,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}30`,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: ElaviewColors.primary,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: ElaviewSpacing.lg,
  },
  typingAvatar: {
    marginRight: ElaviewSpacing.sm,
    marginBottom: ElaviewSpacing.sm,
  },
  typingBubble: {
    backgroundColor: ElaviewColors.surface,
    borderRadius: ElaviewBorderRadius.lg,
    borderBottomLeftRadius: ElaviewBorderRadius.sm,
    padding: ElaviewSpacing.md,
    borderWidth: 1,
    borderColor: `${ElaviewColors.primary}20`,
  },
  typingDotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: ElaviewBorderRadius.full,
    backgroundColor: ElaviewColors.primary,
    marginHorizontal: 2,
    // Note: React Native doesn't support CSS animations like this
    // You'd need to use Animated API for the bouncing effect
  },
  inputContainer: {
    paddingHorizontal: ElaviewSpacing.lg,
    paddingTop: ElaviewSpacing.md,
    paddingBottom: ElaviewSpacing.lg,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
  },
  inputContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: ElaviewSpacing.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: ElaviewColors.surface,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
    borderRadius: ElaviewBorderRadius.lg,
    paddingHorizontal: ElaviewSpacing.md,
    paddingVertical: ElaviewSpacing.md,
    fontSize: 16,
    color: ElaviewColors.text,
    marginRight: ElaviewSpacing.md,
    minHeight: 44,
    maxHeight: 100,
    textAlignVertical: 'top',
  },
  sendButton: {
    borderRadius: ElaviewBorderRadius.lg,
    overflow: 'hidden',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonGradient: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputFooterText: {
    fontSize: 12,
    color: ElaviewColors.textLight,
    marginLeft: ElaviewSpacing.xs,
  },
});