import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Phone, 
  Video, 
  ArrowLeft, 
  Smile, 
  Plus, 
  Image as ImageIcon, 
  FileText, 
  X, 
  MoreVertical, 
  Lock, 
  Unlock, 
  Paintbrush, 
  User as UserIcon, 
  Trash2 
} from 'lucide-react';
import { User, Message, MessageSender, MessageType, ChatSettings } from '../types.ts';
import { MessageBubble } from './MessageBubble.tsx';
import { generateChatResponse } from '../services/geminiService.ts';
import { auth, db } from '../firebase.ts';
import { getChatSecretKey, encryptMessage, decryptMessage } from '../src/lib/encryption.ts';
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, deleteDoc, getDocs } from 'firebase/firestore';

interface ChatWindowProps {
  user: User | null;
  onBack?: () => void;
  onStartCall: (user: User, type: 'voice' | 'video') => void;
  onViewProfile?: (user: User) => void;
  onForwardMessage?: (message: Message) => void;
  initialMessages?: Message[];
  onSaveMessages?: (messages: Message[]) => void;
  settings?: ChatSettings;
  onUpdateSettings?: (settings: ChatSettings) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ 
    user, onBack, onStartCall, onViewProfile, onForwardMessage, 
    initialMessages = [], onSaveMessages, settings = {} as ChatSettings, onUpdateSettings 
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showMediaMenu, setShowMediaMenu] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [isLockedBySession, setIsLockedBySession] = useState(settings.isLocked || false);
  const [pin, setPin] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const isFirstLoad = useRef(true);

  // Sync / Listen to live Firestore messages stream + backup to Cloud SQL
  useEffect(() => {
    if (!user) return;

    if (user.id === '1') {
      // For ChatFly AI (User 1), use local client conversation history
      setMessages(initialMessages);
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) return;

    // Generate unique chatId between currentUser and selected contact, or use the group ID directly
    const chatId = user.id.startsWith('group_') ? user.id : [currentUser.uid, user.id].sort().join('_');

    // Subscribe to Firebase Firestore real-time snapshots
    const messagesCollectionRef = collection(db, 'conversations', chatId, 'messages');
    const q = query(messagesCollectionRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const secretKey = getChatSecretKey(currentUser.uid, user.id);
      const liveMsgs: Message[] = snapshot.docs.map(doc => {
        const data = doc.data();
        let timestampStr = '';
        if (data.createdAt) {
          const d = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
          timestampStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else {
          timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }

        const decryptedText = data.text ? decryptMessage(data.text, secretKey) : '';
        const decryptedMediaUrl = data.mediaUrl ? decryptMessage(data.mediaUrl, secretKey) : undefined;
        const decryptedFileName = data.fileName ? decryptMessage(data.fileName, secretKey) : undefined;

        return {
          id: doc.id as any,
          text: decryptedText,
          sender: data.senderUid === currentUser.uid ? MessageSender.USER : MessageSender.BOT, // BOT is styled as the incoming peer visual bubble
          timestamp: timestampStr,
          type: data.type || 'text',
          mediaUrl: decryptedMediaUrl,
          fileName: decryptedFileName,
          fileSize: data.fileSize || undefined
        };
      });

      setMessages(liveMsgs);
    }, (err) => {
      console.error('Firestore messages subscribe error:', err);
    });

    return () => unsubscribe();
  }, [user?.id]);

  useEffect(() => {
    if (settings.isLocked) {
        setIsLockedBySession(true);
    } else {
        setIsLockedBySession(false);
    }
  }, [settings.isLocked]);

  useEffect(() => {
    if (!isFirstLoad.current && onSaveMessages && user?.id === '1') {
      onSaveMessages(messages);
    }
    isFirstLoad.current = false;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (newMessage.trim() === '' || !user) return;

    const currentInput = newMessage.trim();
    const currentUser = auth.currentUser;
    
    setNewMessage('');
    setShowMediaMenu(false);

    // AI Buddy Handler
    if (user.id === '1') {
      const userMsg: Message = {
        id: Date.now(),
        text: currentInput,
        sender: MessageSender.USER,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'text'
      };
      setMessages(prev => [...prev, userMsg]);
      setIsLoading(true);
      try {
        const { text, sources } = await generateChatResponse(currentInput);
        const aiMsg: Message = {
          id: Date.now() + 1,
          text,
          sender: MessageSender.BOT,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'text',
          sources
        };
        setMessages(prev => [...prev, aiMsg]);
      } catch (err) {
        console.error("Chat AI Error:", err);
      } finally {
        setIsLoading(false);
      }
    } else if (currentUser) {
      // 1. Post to Firestore for real-time signaling
      const chatId = user.id.startsWith('group_') ? user.id : [currentUser.uid, user.id].sort().join('_');
      const messagesCollectionRef = collection(db, 'conversations', chatId, 'messages');
      const secretKey = getChatSecretKey(currentUser.uid, user.id);
      const cipherText = encryptMessage(currentInput, secretKey);

      await addDoc(messagesCollectionRef, {
        senderUid: currentUser.uid,
        receiverId: user.id,
        text: cipherText,
        type: 'text',
        mediaUrl: null,
        fileName: null,
        fileSize: null,
        createdAt: serverTimestamp()
      });

      // 2. Mirror and save inside Cloud SQL (PostgreSQL)
      try {
        const idToken = await currentUser.getIdToken();
        await fetch('/api/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            receiverId: user.id,
            text: cipherText,
            type: 'text'
          })
        });
      } catch (err) {
        console.error('Failed to sync message to Postgres:', err);
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>, type: MessageType) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const mediaUrl = e.target?.result as string;
      const currentUser = auth.currentUser;
      
      setShowMediaMenu(false);

      if (user && user.id === '1') {
        // AI buddy does standard local visual insert
        const mediaMsg: Message = {
          id: Date.now(),
          sender: MessageSender.USER,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: type,
          mediaUrl: mediaUrl,
          fileName: file.name,
          fileSize: (file.size / (1024 * 1024)).toFixed(2) + ' MB'
        };
        setMessages(prev => [...prev, mediaMsg]);
      } else if (user && currentUser) {
         const chatId = user.id.startsWith('group_') ? user.id : [currentUser.uid, user.id].sort().join('_');
         const messagesCollectionRef = collection(db, 'conversations', chatId, 'messages');
         const sizeText = (file.size / (1024 * 1024)).toFixed(2) + ' MB';

         const secretKey = getChatSecretKey(currentUser.uid, user.id);
         const encryptedMediaUrl = encryptMessage(mediaUrl, secretKey);
         const encryptedFileName = encryptMessage(file.name, secretKey);

         // 1. Post to Firestore
         await addDoc(messagesCollectionRef, {
           senderUid: currentUser.uid,
           receiverId: user.id,
           text: '',
           type: type,
           mediaUrl: encryptedMediaUrl,
           fileName: encryptedFileName,
           fileSize: sizeText,
           createdAt: serverTimestamp()
         });

         // 2. Post to Cloud SQL Backend
         try {
           const idToken = await currentUser.getIdToken();
           await fetch('/api/messages', {
             method: 'POST',
             headers: {
               'Content-Type': 'application/json',
               'Authorization': `Bearer ${idToken}`
             },
             body: JSON.stringify({
               receiverId: user.id,
               text: '',
               type: type,
               mediaUrl: encryptedMediaUrl,
               fileName: encryptedFileName,
               fileSize: sizeText
             })
           });
         } catch (err) {
           console.error('Failed to sync uploaded file to Postgres:', err);
         }
      }
    };

    reader.readAsDataURL(file);
  };

  const handleWallpaperChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        onUpdateSettings?.({ ...settings, wallpaper: e.target?.result as string });
        setShowOptionsMenu(false);
    };
    reader.readAsDataURL(file);
  };

  const handleClearChat = async () => {
    if (!user) return;
    if (confirm("Clear all messages in this chat?")) {
        if (user.id === '1') {
          setMessages([]);
        } else {
          // Clear real-time Firestore room
          const currentUser = auth.currentUser;
          if (currentUser) {
            const chatId = user.id.startsWith('group_') ? user.id : [currentUser.uid, user.id].sort().join('_');
            const messagesCollectionRef = collection(db, 'conversations', chatId, 'messages');
            try {
              const snapshot = await getDocs(messagesCollectionRef);
              snapshot.docs.forEach(async (doc) => {
                await deleteDoc(doc.ref);
              });
            } catch (err) {
              console.error('Failed to purge Firestore messages room:', err);
            }
          }
          setMessages([]);
        }
        setShowOptionsMenu(false);
    }
  };

  const toggleLock = () => {
    onUpdateSettings?.({ ...settings, isLocked: !settings.isLocked });
    setShowOptionsMenu(false);
  };

  const handleUnlock = () => {
    if (pin.length >= 4) {
        setIsLockedBySession(false);
        setPin('');
    }
  };

  if (!user) return null;

  if (isLockedBySession) {
    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-950 p-8">
            <motion.div 
               initial={{ opacity: 0, scale: 0.9, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               className="p-6 bg-white/5 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 flex flex-col items-center shadow-2xl max-w-xs w-full"
            >
                <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-6">
                    <Lock className="w-8 h-8 text-primary stroke-[2.2]" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Chat Locked</h2>
                <p className="text-xs text-gray-400 text-center mb-8">Enter your 4-digit PIN to access conversation with {user.name}</p>
                
                <div className="flex gap-4 mb-8">
                    {[0,1,2,3].map(i => (
                        <div key={i} className={`w-3.5 h-3.5 rounded-full border-2 border-primary/50 transition-all ${pin.length > i ? 'bg-primary scale-110 shadow-[0_0_10px_rgba(10,132,255,0.8)]' : ''}`}></div>
                    ))}
                </div>

                <div className="grid grid-cols-3 gap-3 w-full">
                    {[1,2,3,4,5,6,7,8,9].map(num => (
                        <motion.button 
                            key={num} 
                            onClick={() => pin.length < 4 && setPin(p => p + num)}
                            whileTap={{ scale: 0.88 }}
                            className="h-12 flex items-center justify-center bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold transition-all"
                        >
                            {num}
                        </motion.button>
                    ))}
                    <button onClick={() => setPin('')} className="h-12 flex items-center justify-center text-red-400 text-xs font-bold uppercase tracking-widest cursor-pointer">Clear</button>
                    <motion.button 
                      onClick={() => pin.length < 4 && setPin(p => p + '0')} 
                      whileTap={{ scale: 0.88 }}
                      className="h-12 flex items-center justify-center bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold mb-1"
                    >
                      0
                    </motion.button>
                    <button onClick={handleUnlock} className="h-12 flex items-center justify-center text-primary text-xs font-bold uppercase tracking-widest cursor-pointer">OK</button>
                </div>
                
                <button onClick={onBack} className="mt-8 text-xs text-gray-500 hover:text-white transition-colors cursor-pointer">Go Back</button>
            </motion.div>
        </div>
    );
  }

  const isInputEmpty = newMessage.trim() === '';

  return (
    <div 
        className="w-full h-full flex flex-col bg-gray-50 dark:bg-zinc-950 overflow-hidden relative"
        style={{
            backgroundImage: settings.wallpaper ? `url(${settings.wallpaper})` : "url('https://www.transparenttextures.com/patterns/cubes.png')",
            backgroundSize: settings.wallpaper ? 'cover' : 'auto',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
        }}
    >
      <div className={`absolute inset-0 pointer-events-none -z-0 ${settings.wallpaper ? 'bg-white/30 dark:bg-black/50 backdrop-blur-[2px]' : ''}`}></div>

      <header className={`flex-shrink-0 flex items-center p-3.5 backdrop-blur-2xl border-b z-30 transition-all ${settings.wallpaper ? 'bg-white/40 dark:bg-zinc-900/40 border-white/20' : 'bg-white/80 dark:bg-zinc-900/80 border-gray-100 dark:border-zinc-900/80'}`}>
        {onBack && (
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onBack} 
            className="mr-2 p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-all text-gray-700 dark:text-gray-300"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]"/>
          </motion.button>
        )}
        <div onClick={() => onViewProfile?.(user)} className="flex items-center cursor-pointer flex-grow min-w-0 group">
          <div className="relative">
            <img src={user.avatar} className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border-2 border-white dark:border-zinc-800 shadow-sm transition-transform group-hover:scale-105" />
            {user.online && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-secondary rounded-full border-2 border-white dark:border-zinc-900"></span>}
          </div>
          <div className="ml-3 min-w-0">
            <h2 className="font-bold text-gray-900 dark:text-white truncate text-sm">{user.name}</h2>
            <p className="text-[9px] text-secondary font-black uppercase tracking-widest">{user.online ? 'Online' : 'Offline'}</p>
          </div>
        </div>
        <div className="flex space-x-1.5 flex-shrink-0 relative">
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => onStartCall(user, 'voice')} 
              className="p-2.5 bg-black/5 dark:bg-white/5 rounded-full text-gray-500 hover:text-primary transition-all cursor-pointer"
            >
              <Phone className="w-4.5 h-4.5 stroke-[2.2]"/>
            </motion.button>
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => onStartCall(user, 'video')} 
              className="p-2.5 bg-black/5 dark:bg-white/5 rounded-full text-gray-500 hover:text-primary transition-all cursor-pointer"
            >
              <Video className="w-4.5 h-4.5 stroke-[2.2]"/>
            </motion.button>
            <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                className={`p-2.5 rounded-full transition-all cursor-pointer ${showOptionsMenu ? 'bg-primary text-white' : 'bg-black/5 dark:bg-white/5 text-gray-500 hover:text-primary'}`}
            >
                <MoreVertical className="w-4.5 h-4.5 stroke-[2.2]"/>
            </motion.button>

            <AnimatePresence>
              {showOptionsMenu && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    className="absolute top-12 right-0 w-48 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-2xl border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-2xl py-2 z-50 overflow-hidden text-sm"
                  >
                      <button onClick={() => { setShowOptionsMenu(false); onViewProfile?.(user); }} className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white flex items-center gap-3 transition-colors cursor-pointer">
                          <UserIcon className="w-4 h-4 stroke-[2]" /> View Profile
                      </button>
                      <button onClick={() => wallpaperInputRef.current?.click()} className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white flex items-center gap-3 transition-colors cursor-pointer">
                          <Paintbrush className="w-4 h-4 stroke-[2]" /> Change Wallpaper
                      </button>
                      <button onClick={toggleLock} className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white flex items-center gap-3 transition-colors cursor-pointer">
                          {settings.isLocked ? <Unlock className="w-4 h-4 stroke-[2]" /> : <Lock className="w-4 h-4 stroke-[2]" />}
                          {settings.isLocked ? 'Unlock Chat' : 'Lock Chat'}
                      </button>
                      <hr className="my-1 border-gray-100 dark:border-zinc-800" />
                      <button onClick={handleClearChat} className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-500 hover:bg-red-500 hover:text-white flex items-center gap-3 transition-colors cursor-pointer">
                          <Trash2 className="w-4 h-4 stroke-[2]" /> Clear Chat
                      </button>
                  </motion.div>
              )}
            </AnimatePresence>
        </div>
      </header>

      <main className="flex-grow p-4 overflow-y-auto space-y-4 scrollbar-hide relative z-10 text-sm">
        {messages.map(m => (
            <MessageBubble 
                key={m.id} 
                message={m} 
                onLike={(id) => setMessages(prev => prev.map(msg => msg.id === id ? { ...msg, isLiked: !msg.isLiked } : msg))}
                onForward={onForwardMessage}
            />
        ))}
        {isLoading && (
          <div className="flex space-x-1 p-3 bg-white/70 dark:bg-zinc-800/70 backdrop-blur-md rounded-2xl w-fit shadow-sm border border-white/20">
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce"></div>
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce delay-75"></div>
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce delay-150"></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      <AnimatePresence>
        {showMediaMenu && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="absolute bottom-20 left-4 z-50 flex flex-col gap-2.5"
          >
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => imageInputRef.current?.click()} 
                className="flex items-center gap-2.5 p-3 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl rounded-full shadow-2xl border border-gray-100 dark:border-zinc-800/80 text-gray-800 dark:text-white text-left cursor-pointer"
              >
                  <div className="p-1.5 bg-blue-500 rounded-full text-white"><ImageIcon className="w-4 h-4 stroke-[2.2]" /></div>
                  <span className="font-bold text-xs pr-1.5">Photo</span>
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => videoInputRef.current?.click()} 
                className="flex items-center gap-2.5 p-3 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl rounded-full shadow-2xl border border-gray-100 dark:border-zinc-800/80 text-gray-800 dark:text-white text-left cursor-pointer"
              >
                  <div className="p-1.5 bg-purple-500 rounded-full text-white"><Video className="w-4 h-4 stroke-[2.2]" /></div>
                  <span className="font-bold text-xs pr-1.5">Video</span>
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => fileInputRef.current?.click()} 
                className="flex items-center gap-2.5 p-3 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl rounded-full shadow-2xl border border-gray-100 dark:border-zinc-800/80 text-gray-800 dark:text-white text-left cursor-pointer"
              >
                  <div className="p-1.5 bg-orange-500 rounded-full text-white"><FileText className="w-4 h-4 stroke-[2.2]" /></div>
                  <span className="font-bold text-xs pr-1.5">Document</span>
              </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'image')} />
      <input type="file" ref={videoInputRef} className="hidden" accept="video/*" onChange={(e) => handleFileUpload(e, 'video')} />
      <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => handleFileUpload(e, 'file')} />
      <input type="file" ref={wallpaperInputRef} className="hidden" accept="image/*" onChange={handleWallpaperChange} />

      <footer className="p-3 bg-transparent relative flex-shrink-0 pb-6 z-20">
        <div className="flex items-center gap-2.5 w-full max-w-full">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowMediaMenu(!showMediaMenu)} 
            className={`p-3 backdrop-blur-xl rounded-full flex-shrink-0 shadow-lg border border-transparent hover:border-gray-100 dark:hover:border-zinc-800 transition-all cursor-pointer ${showMediaMenu ? 'bg-primary text-white' : 'bg-white/40 dark:bg-zinc-800/40 text-gray-500'}`}
          >
            {showMediaMenu ? <X className="w-5 h-5 stroke-[2.2]" /> : <Plus className="w-5 h-5 stroke-[2.2]" />}
          </motion.button>
          
          <div className="flex-grow flex items-center bg-white/40 dark:bg-zinc-800/40 backdrop-blur-xl rounded-2xl px-3 min-w-0 shadow-lg border border-white/20">
            <button onClick={() => inputRef.current?.focus()} className="p-1.5 transition-colors flex-shrink-0 hover:text-primary text-gray-400 cursor-pointer">
              <Smile className="w-5 h-5 stroke-[2.2]" />
            </button>
            <input
              ref={inputRef}
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              onFocus={() => { setShowMediaMenu(false); setShowOptionsMenu(false); }}
              placeholder="Type a message..."
              className="flex-grow bg-transparent py-3.5 px-1.5 text-sm text-gray-800 dark:text-gray-100 outline-none min-w-0 font-medium"
            />
          </div>

          <motion.button 
            whileHover={{ scale: isInputEmpty || isLoading ? 1 : 1.1 }}
            whileTap={{ scale: isInputEmpty || isLoading ? 1 : 0.9 }}
            onClick={handleSendMessage} 
            disabled={isInputEmpty || isLoading}
            className={`p-3.5 rounded-full flex-shrink-0 transition-all shadow-xl cursor-pointer ${isInputEmpty || isLoading ? 'bg-black/10 dark:bg-white/10 text-gray-400' : 'bg-primary text-white hover:shadow-primary/40'}`}
          >
            <Send className="w-4.5 h-4.5 stroke-[2.2]" />
          </motion.button>
        </div>
      </footer>
    </div>
  );
};
