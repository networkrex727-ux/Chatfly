
export interface User {
  id: string;
  name: string;
  avatar: string;
  online: boolean;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  status?: string;
  phone?: string;
  frame?: 'none' | 'gold' | 'neon' | 'cyber';
  socialLinks?: { platform: string; url: string }[];
}

export enum MessageSender {
  USER = 'user',
  BOT = 'bot',
}

export type MessageType = 'text' | 'image' | 'video' | 'file' | 'payment';

export interface GroundingSource {
  web?: {
    uri: string;
    title: string;
  };
}

export interface Message {
  id: number;
  text?: string;
  timestamp: string;
  sender: MessageSender;
  type?: MessageType;
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  amount?: string;
  paymentStatus?: 'pending' | 'completed';
  sources?: GroundingSource[];
  isLiked?: boolean;
  forwardedFrom?: string;
}

export interface ChatSettings {
    wallpaper?: string;
    isLocked?: boolean;
}

export interface Chat {
  id: string;
  user: User;
  messages: Message[];
  settings?: ChatSettings;
}

export enum NavItem {
    CHATS = 'chats',
    UPDATES = 'updates',
    COMMUNITIES = 'communities',
    CALLS = 'calls',
}
