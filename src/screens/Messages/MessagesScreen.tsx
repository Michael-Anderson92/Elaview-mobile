import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import {
  Ionicons,
  MaterialIcons,
  FontAwesome,
  AntDesign,
} from '@expo/vector-icons';

// Import your theme
import { ElaviewColors, ElaviewGradients } from '../../theme';

// Mock data types (replace with your actual types)
interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: string;
  created_date: string;
  is_read: boolean;
  system_data?: any;
  isOptimistic?: boolean;
}

interface User {
  id: string;
  full_name: string;
  profile_image?: string;
  blocked_users?: string[];
}

interface Conversation {
  id: string;
  participant_ids: string[];
  lastMessage: string;
  lastActivity: Date;
  unreadCount: number;
  isNew?: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Conversation Item Component
const ConversationItem = ({ 
  conversation, 
  onSelect, 
  isSelected, 
  currentUser, 
  allUsers 
}: {
  conversation: Conversation;
  onSelect: (conv: Conversation) => void;
  isSelected: boolean;
  currentUser: User;
  allUsers: Record<string, User>;
}) => {
  const otherUserId = conversation.participant_ids.find(id => id !== currentUser.id);
  const otherUser = allUsers[otherUserId];

  if (!otherUser) return null;

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${diffInMinutes}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    return `${Math.floor(diffInMinutes / 1440)}d`;
  };

  return (
    <TouchableOpacity
      onPress={() => onSelect(conversation)}
      style={[
        styles.conversationItem,
        isSelected && styles.conversationItemSelected
      ]}
      activeOpacity={0.7}
    >
      <View style={styles.conversationContent}>
        <View style={styles.avatarContainer}>
          <Image 
            source={{
              uri: otherUser.profile_image || 
                `https://ui-avatars.com/api/?name=${encodeURIComponent(otherUser.full_name)}&background=e574bc&color=fff&size=48`
            }}
            style={styles.avatar}
          />
          <View style={styles.onlineIndicator} />
        </View>
        
        <View style={styles.conversationDetails}>
          <View style={styles.conversationHeader}>
            <Text style={[styles.userName, isSelected && styles.userNameSelected]} numberOfLines={1}>
              {otherUser.full_name}
            </Text>
            <Text style={styles.timeStamp}>
              {formatTimeAgo(conversation.lastActivity)}
            </Text>
          </View>
          
          <View style={styles.conversationFooter}>
            <Text style={styles.lastMessage} numberOfLines={1}>
              {conversation.lastMessage}
            </Text>
            {conversation.unreadCount > 0 && (
              <LinearGradient
                colors={ElaviewGradients.primary}
                style={styles.unreadBadge}
              >
                <Text style={styles.unreadCount}>
                  {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                </Text>
              </LinearGradient>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// Message Item Component
const MessageItem = ({ 
  message, 
  currentUser, 
  onSystemMessagePress,
  onApproveChange,
  onDenyChange,
  isLoading
}: {
  message: Message;
  currentUser: User;
  onSystemMessagePress?: (msg: Message) => void;
  onApproveChange?: (msg: Message) => void;
  onDenyChange?: (msg: Message) => void;
  isLoading?: boolean;
}) => {
  const isMyMessage = message.sender_id === currentUser?.id;
  const isSystemMessage = ['system', 'booking_request', 'booking_acknowledgment', 'booking_confirmed', 'booking_cancelled', 'campaign_start', 'campaign_end', 'payment_due', 'payment_received', 'invoice_created', 'user_blocked', 'user_unblocked', 'campaign_change_request', 'booking_change_approved', 'booking_change_denied'].includes(message.message_type);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const getSystemMessageIcon = (type: string) => {
    const iconMap = {
      booking_request: 'info-circle',
      booking_confirmed: 'check-circle',
      booking_cancelled: 'times-circle',
      campaign_start: 'play-circle',
      campaign_end: 'stop-circle',
      invoice_created: 'file-text',
      payment_received: 'check-circle',
      campaign_change_request: 'info-circle',
      booking_change_approved: 'check-circle',
      booking_change_denied: 'times-circle',
    };
    return iconMap[type] || 'info-circle';
  };

  const getSystemMessageColor = (type: string) => {
    const colorMap = {
      booking_request: '#3B82F6',
      booking_confirmed: '#10B981',
      booking_cancelled: '#EF4444',
      campaign_start: '#10B981',
      campaign_end: '#6B7280',
      invoice_created: '#F59E0B',
      payment_received: '#10B981',
      campaign_change_request: '#3B82F6',
      booking_change_approved: '#10B981',
      booking_change_denied: '#EF4444',
    };
    return colorMap[type] || '#6B7280';
  };

  if (isSystemMessage) {
    if (message.message_type === 'campaign_change_request') {
      const { original_start_date, original_end_date, new_start_date, new_end_date, price_difference, request_status } = message.system_data || {};
      const isOwner = message.recipient_id === currentUser.id;
      
      return (
        <View style={styles.systemMessageContainer}>
          <View style={[styles.systemMessage, { borderLeftColor: getSystemMessageColor(message.message_type) }]}>
            <View style={styles.systemMessageHeader}>
              <FontAwesome 
                name={getSystemMessageIcon(message.message_type)} 
                size={20} 
                color={getSystemMessageColor(message.message_type)} 
              />
              <Text style={styles.systemMessageTitle}>Campaign Change Request</Text>
            </View>
            
            <View style={styles.changeRequestDetails}>
              <Text style={styles.changeRequestLabel}>From:</Text>
              <Text style={styles.changeRequestValue}>
                {new Date(original_start_date).toLocaleDateString()} to {new Date(original_end_date).toLocaleDateString()}
              </Text>
              
              <Text style={styles.changeRequestLabel}>To:</Text>
              <Text style={styles.changeRequestValue}>
                {new Date(new_start_date).toLocaleDateString()} to {new Date(new_end_date).toLocaleDateString()}
              </Text>
              
              <Text style={styles.changeRequestLabel}>Price Difference:</Text>
              <Text style={[
                styles.changeRequestValue,
                { color: price_difference >= 0 ? '#10B981' : '#EF4444' }
              ]}>
                {price_difference >= 0 ? '+' : ''}${price_difference?.toLocaleString()}
              </Text>
            </View>

            {isOwner && request_status === 'pending' ? (
              <View style={styles.changeRequestButtons}>
                <TouchableOpacity
                  style={[styles.changeRequestButton, styles.approveButton]}
                  onPress={() => onApproveChange?.(message)}
                  disabled={isLoading}
                >
                  <Text style={styles.changeRequestButtonText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.changeRequestButton, styles.denyButton]}
                  onPress={() => onDenyChange?.(message)}
                  disabled={isLoading}
                >
                  <Text style={styles.changeRequestButtonText}>Deny</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.statusBadge, { backgroundColor: 
                request_status === 'approved' ? '#10B981' : 
                request_status === 'denied' ? '#EF4444' : '#F59E0B' 
              }]}>
                <Text style={styles.statusBadgeText}>{request_status}</Text>
              </View>
            )}
            
            <Text style={styles.systemMessageTime}>
              {formatTime(message.created_date)}
            </Text>
          </View>
        </View>
      );
    }

    const isClickable = message.system_data && (message.system_data.invoice_id || message.system_data.booking_id);
    
    return (
      <View style={styles.systemMessageContainer}>
        <TouchableOpacity
          style={[styles.systemMessage, { borderLeftColor: getSystemMessageColor(message.message_type) }]}
          onPress={() => isClickable && onSystemMessagePress?.(message)}
          disabled={!isClickable}
          activeOpacity={isClickable ? 0.7 : 1}
        >
          <View style={styles.systemMessageHeader}>
            <FontAwesome 
              name={getSystemMessageIcon(message.message_type)} 
              size={20} 
              color={getSystemMessageColor(message.message_type)} 
            />
            <Text style={styles.systemMessageText}>{message.content}</Text>
          </View>
          <Text style={styles.systemMessageTime}>
            {formatTime(message.created_date)}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.messageContainer, isMyMessage ? styles.myMessageContainer : styles.otherMessageContainer]}>
      {isMyMessage ? (
        <LinearGradient
          colors={ElaviewGradients.primary}
          style={[styles.messageBubble, styles.myMessageBubble]}
        >
          <Text style={styles.myMessageText}>{message.content}</Text>
          <Text style={styles.myMessageTime}>{formatTime(message.created_date)}</Text>
        </LinearGradient>
      ) : (
        <View style={[styles.messageBubble, styles.otherMessageBubble]}>
          <Text style={styles.otherMessageText}>{message.content}</Text>
          <Text style={styles.otherMessageTime}>{formatTime(message.created_date)}</Text>
        </View>
      )}
    </View>
  );
};

// Main Messages Screen Component
export default function MessagesScreen() {
  const navigation = useNavigation();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<Record<string, User>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showConversationsList, setShowConversationsList] = useState(true);

  const flatListRef = useRef<FlatList>(null);

  // Mock data loading functions (replace with your actual API calls)
  const loadInitialData = async () => {
    setIsPageLoading(true);
    try {
      // Mock user data
      const mockCurrentUser: User = {
        id: 'user1',
        full_name: 'John Doe',
        profile_image: null,
        blocked_users: []
      };

      const mockUsers: Record<string, User> = {
        'user2': { id: 'user2', full_name: 'Jane Smith', profile_image: null },
        'user3': { id: 'user3', full_name: 'Bob Johnson', profile_image: null },
      };

      const mockConversations: Conversation[] = [
        {
          id: 'conv1',
          participant_ids: ['user1', 'user2'],
          lastMessage: 'Hey, is the billboard still available?',
          lastActivity: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
          unreadCount: 2
        },
        {
          id: 'conv2',
          participant_ids: ['user1', 'user3'],
          lastMessage: 'Thanks for the quick response!',
          lastActivity: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
          unreadCount: 0
        }
      ];

      setCurrentUser(mockCurrentUser);
      setAllUsers(mockUsers);
      setConversations(mockConversations);
      
      if (mockConversations.length > 0) {
        setSelectedConversation(mockConversations[0]);
      }
      
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
    setIsPageLoading(false);
  };

  const loadMessages = async () => {
    if (!selectedConversation || !currentUser) return;
    
    setIsLoading(true);
    try {
      // Mock messages data
      const mockMessages: Message[] = [
        {
          id: 'msg1',
          sender_id: 'user2',
          recipient_id: 'user1',
          content: 'Hi! I saw your billboard listing and I\'m interested.',
          message_type: 'text',
          created_date: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
          is_read: true
        },
        {
          id: 'msg2',
          sender_id: 'user1',
          recipient_id: 'user2',
          content: 'Great! It\'s still available. What dates are you looking at?',
          message_type: 'text',
          created_date: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
          is_read: true
        },
        {
          id: 'msg3',
          sender_id: 'user2',
          recipient_id: 'user1',
          content: 'Hey, is the billboard still available?',
          message_type: 'text',
          created_date: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          is_read: false
        }
      ];
      
      setMessages(mockMessages);
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
    } catch (error) {
      console.error('Error loading messages:', error);
    }
    setIsLoading(false);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !currentUser) return;
    
    const messageContent = newMessage.trim();
    const otherUserId = selectedConversation.participant_ids.find(id => id !== currentUser.id);
    
    const optimisticMessage: Message = {
      id: `optimistic-${Date.now()}`,
      sender_id: currentUser.id,
      recipient_id: otherUserId!,
      content: messageContent,
      message_type: 'text',
      created_date: new Date().toISOString(),
      is_read: false,
      isOptimistic: true
    };

    setMessages(prev => [...prev, optimisticMessage]);
    setNewMessage('');
    setIsSending(true);

    try {
      // Mock API call - replace with actual API
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const sentMessage: Message = {
        ...optimisticMessage,
        id: `msg-${Date.now()}`,
        isOptimistic: false
      };
      
      setMessages(prev => prev.map(m => m.id === optimisticMessage.id ? sentMessage : m));
      
      // Update conversation
      setConversations(prev => {
        const updatedConvo = {
          ...selectedConversation,
          lastMessage: sentMessage.content,
          lastActivity: new Date(sentMessage.created_date),
          isNew: false
        };
        setSelectedConversation(updatedConvo);
        
        const otherConvos = prev.filter(c => c.id !== selectedConversation.id);
        return [updatedConvo, ...otherConvos];
      });

      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);

    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
      setNewMessage(messageContent);
    } finally {
      setIsSending(false);
    }
  };

  const handleSystemMessagePress = (message: Message) => {
    Alert.alert(
      'System Message',
      'System message details would be shown here.',
      [{ text: 'OK' }]
    );
  };

  const handleApproveChange = (message: Message) => {
    Alert.alert(
      'Approve Change',
      'Are you sure you want to approve this change request?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Approve', onPress: () => console.log('Change approved') }
      ]
    );
  };

  const handleDenyChange = (message: Message) => {
    Alert.alert(
      'Deny Change',
      'Are you sure you want to deny this change request?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Deny', style: 'destructive', onPress: () => console.log('Change denied') }
      ]
    );
  };

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setShowConversationsList(false);
    loadMessages();
  };

  const handleBackToConversations = () => {
    setShowConversationsList(true);
    setSelectedConversation(null);
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (selectedConversation && !selectedConversation.isNew) {
      loadMessages();
    } else {
      setMessages([]);
    }
  }, [selectedConversation?.id]);

  const otherUser = useMemo(() => {
    if (!selectedConversation || !currentUser) return null;
    const otherParticipantId = selectedConversation.participant_ids.find(id => id !== currentUser.id);
    return allUsers[otherParticipantId];
  }, [selectedConversation, currentUser, allUsers]);

  const filteredConversations = conversations.filter(c => {
    if (!currentUser || !allUsers) return false;
    const otherUserId = c.participant_ids.find(id => id !== currentUser.id);
    const user = allUsers[otherUserId];
    return user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (isPageLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={ElaviewGradients.primary}
          style={styles.loadingIcon}
        >
          <ActivityIndicator size="large" color="white" />
        </LinearGradient>
        <Text style={styles.loadingText}>Loading your conversations...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      
      {/* Conversations List */}
      {showConversationsList && (
        <View style={styles.conversationsContainer}>
          {/* Header */}
          <BlurView intensity={80} style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.headerTitle}>
                <LinearGradient
                  colors={ElaviewGradients.primary}
                  style={styles.headerIcon}
                >
                  <Ionicons name="chatbubbles" size={24} color="white" />
                </LinearGradient>
                <Text style={styles.headerTitleText}>Messages</Text>
              </View>
            </View>
            
            {/* Search */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={ElaviewColors.textSecondary} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search contacts..."
                placeholderTextColor={ElaviewColors.textSecondary}
                value={searchTerm}
                onChangeText={setSearchTerm}
              />
            </View>
          </BlurView>

          {/* Conversations List */}
          <FlatList
            data={filteredConversations}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ConversationItem
                conversation={item}
                onSelect={handleSelectConversation}
                isSelected={selectedConversation?.id === item.id}
                currentUser={currentUser!}
                allUsers={allUsers}
              />
            )}
            contentContainerStyle={styles.conversationsList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="chatbubbles-outline" size={64} color={ElaviewColors.textSecondary} />
                <Text style={styles.emptyStateTitle}>No conversations found</Text>
                <Text style={styles.emptyStateSubtitle}>Start a conversation from a property details page</Text>
              </View>
            }
          />
        </View>
      )}

      {/* Chat Screen */}
      {!showConversationsList && selectedConversation && otherUser && (
        <KeyboardAvoidingView 
          style={styles.chatContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Chat Header */}
          <BlurView intensity={80} style={styles.chatHeader}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={handleBackToConversations}
            >
              <Ionicons name="arrow-back" size={24} color={ElaviewColors.text} />
            </TouchableOpacity>
            
            <View style={styles.chatUserInfo}>
              <Image 
                source={{
                  uri: otherUser.profile_image || 
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(otherUser.full_name)}&background=e574bc&color=fff&size=40`
                }}
                style={styles.chatAvatar}
              />
              <View style={styles.chatUserDetails}>
                <Text style={styles.chatUserName}>{otherUser.full_name}</Text>
                <View style={styles.onlineStatus}>
                  <View style={styles.onlineIndicatorSmall} />
                  <Text style={styles.onlineText}>Online</Text>
                </View>
              </View>
            </View>
            
            <TouchableOpacity style={styles.chatMenuButton}>
              <Ionicons name="ellipsis-vertical" size={24} color={ElaviewColors.text} />
            </TouchableOpacity>
          </BlurView>

          {/* Messages */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MessageItem
                message={item}
                currentUser={currentUser!}
                onSystemMessagePress={handleSystemMessagePress}
                onApproveChange={handleApproveChange}
                onDenyChange={handleDenyChange}
                isLoading={isLoading}
              />
            )}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              isLoading ? (
                <View style={styles.messagesLoadingContainer}>
                  <ActivityIndicator size="large" color={ElaviewColors.primary} />
                </View>
              ) : (
                <View style={styles.emptyMessages}>
                  <Ionicons name="chatbubble-outline" size={64} color={ElaviewColors.textSecondary} />
                  <Text style={styles.emptyMessagesTitle}>No messages yet</Text>
                  <Text style={styles.emptyMessagesSubtitle}>Start the conversation!</Text>
                </View>
              )
            }
          />

          {/* Message Input */}
          <BlurView intensity={80} style={styles.messageInputContainer}>
            <View style={styles.messageInputContent}>
              <TextInput
                style={styles.messageInput}
                placeholder="Type your message..."
                placeholderTextColor={ElaviewColors.textSecondary}
                value={newMessage}
                onChangeText={setNewMessage}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                style={[styles.sendButton, (!newMessage.trim() || isSending) && styles.sendButtonDisabled]}
                onPress={handleSendMessage}
                disabled={!newMessage.trim() || isSending}
              >
                <LinearGradient
                  colors={(!newMessage.trim() || isSending) ? ['#ccc', '#ccc'] : ElaviewGradients.primary}
                  style={styles.sendButtonGradient}
                >
                  {isSending ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Ionicons name="send" size={20} color="white" />
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </BlurView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ElaviewColors.background,
  },
  
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: ElaviewColors.background,
  },
  loadingIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 16,
    color: ElaviewColors.textSecondary,
    fontWeight: '500',
  },

  // Conversations List
  conversationsContainer: {
    flex: 1,
  },
  header: {
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  headerContent: {
    marginBottom: 16,
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: ElaviewColors.text,
  },

  conversationsList: {
    padding: 16,
  },
  conversationItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  conversationItemSelected: {
    backgroundColor: 'rgba(229, 116, 188, 0.1)',
    borderColor: 'rgba(229, 116, 188, 0.3)',
  },
  conversationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: ElaviewColors.border,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: 'white',
  },
  conversationDetails: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    flex: 1,
  },
  userNameSelected: {
    color: ElaviewColors.primary,
  },
  timeStamp: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    backgroundColor: 'rgba(229, 116, 188, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  conversationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 24,
    alignItems: 'center',
  },
  unreadCount: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
  },

  // Empty States
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },

  // Chat
  chatContainer: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: ElaviewColors.border,
  },
  backButton: {
    marginRight: 16,
  },
  chatUserInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chatAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: ElaviewColors.border,
  },
  chatUserDetails: {
    flex: 1,
  },
  chatUserName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
  },
  onlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  onlineIndicatorSmall: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  onlineText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  chatMenuButton: {
    marginLeft: 16,
  },

  // Messages
  messagesList: {
    padding: 16,
    paddingBottom: 120,
  },
  messagesLoadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyMessages: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyMessagesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyMessagesSubtitle: {
    fontSize: 14,
    color: ElaviewColors.textSecondary,
  },

  messageContainer: {
    marginBottom: 8,
    maxWidth: SCREEN_WIDTH * 0.8,
  },
  myMessageContainer: {
    alignSelf: 'flex-end',
  },
  otherMessageContainer: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    padding: 12,
    borderRadius: 16,
  },
  myMessageBubble: {
    borderBottomRightRadius: 4,
  },
  otherMessageBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  myMessageText: {
    fontSize: 14,
    color: 'white',
    lineHeight: 20,
  },
  otherMessageText: {
    fontSize: 14,
    color: ElaviewColors.text,
    lineHeight: 20,
  },
  myMessageTime: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  otherMessageTime: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    alignSelf: 'flex-end',
    marginTop: 4,
  },

  // System Messages
  systemMessageContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  systemMessage: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    maxWidth: SCREEN_WIDTH * 0.85,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  systemMessageHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 8,
  },
  systemMessageTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ElaviewColors.text,
    flex: 1,
  },
  systemMessageText: {
    fontSize: 14,
    color: ElaviewColors.text,
    flex: 1,
    lineHeight: 20,
  },
  systemMessageTime: {
    fontSize: 12,
    color: ElaviewColors.textSecondary,
    alignSelf: 'flex-end',
    marginTop: 8,
  },

  // Change Request
  changeRequestDetails: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  changeRequestLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: ElaviewColors.textSecondary,
    marginTop: 8,
  },
  changeRequestValue: {
    fontSize: 14,
    color: ElaviewColors.text,
    marginTop: 2,
  },
  changeRequestButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  changeRequestButton: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#10B981',
  },
  denyButton: {
    backgroundColor: '#EF4444',
  },
  changeRequestButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
    textTransform: 'capitalize',
  },

  // Message Input
  messageInputContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: ElaviewColors.border,
  },
  messageInputContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  messageInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: ElaviewColors.text,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: ElaviewColors.border,
  },
  sendButton: {
    width: 44,
    height: 44,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});