import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MoreVertical, Plus, Sparkles, UserPlus, Users2, Settings, User } from 'lucide-react';
import { User as UserType } from '../types';

interface ChatListProps {
  users: UserType[];
  selectedUser: UserType | null;
  onSelectUser: (user: UserType) => void;
  onShowProfile: () => void;
  onAddNewContact: () => void;
  onNewGroup: () => void;
  onNewCommunity: () => void;
  onShowSettings: () => void;
  onAIStart: () => void;
}

const ChatListItem: React.FC<{ 
  user: UserType; 
  isSelected: boolean; 
  onSelect: () => void;
}> = ({ user, isSelected, onSelect }) => (
  <motion.div
    onClick={onSelect}
    className={`flex items-center p-3.5 cursor-pointer rounded-2xl transition-all mb-2 border ${
      isSelected 
        ? 'bg-primary text-white shadow-lg shadow-primary/25 border-primary scale-[0.98]' 
        : 'bg-white dark:bg-zinc-900 border-gray-100/30 dark:border-zinc-800/20 hover:bg-gray-50 dark:hover:bg-zinc-800/40 active:scale-[0.98]'
    }`}
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ scale: isSelected ? 0.98 : 1.01 }}
    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
  >
    <div className="relative flex-shrink-0">
      <img 
        src={user.avatar} 
        alt={user.name} 
        className={`w-12 h-12 rounded-xl object-cover shadow-md transition-transform ${isSelected ? 'scale-105' : ''}`} 
      />
      {user.online && (
        <span className="absolute -bottom-1 -right-1 block h-3.5 w-3.5 bg-secondary rounded-full border-2 border-white dark:border-zinc-900 shadow-sm animate-pulse"></span>
      )}
    </div>
    <div className="flex-grow ml-3.5 min-w-0">
      <div className="flex justify-between items-center">
        <h3 className={`font-bold text-sm truncate ${isSelected ? 'text-white' : 'text-gray-900 dark:text-gray-100'}`}>
          {user.name}
        </h3>
        <p className={`text-[9px] font-black tracking-tighter ${isSelected ? 'text-white/70' : 'text-gray-400 dark:text-zinc-500 uppercase'}`}>
          {user.lastMessageTime}
        </p>
      </div>
      <div className="flex justify-between items-center mt-0.5">
        <p className={`text-xs truncate w-full font-medium ${isSelected ? 'text-white/80' : 'text-gray-500 dark:text-zinc-400'}`}>
          {user.lastMessage}
        </p>
        {user.unreadCount > 0 && !isSelected && (
          <span className="bg-primary text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-lg flex-shrink-0 ml-2">
            {user.unreadCount}
          </span>
        )}
      </div>
    </div>
  </motion.div>
);

export const ChatList: React.FC<ChatListProps> = ({ 
  users, 
  selectedUser, 
  onSelectUser, 
  onShowProfile, 
  onAddNewContact, 
  onNewGroup,
  onNewCommunity,
  onShowSettings,
  onAIStart 
}) => {
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuRef]);

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (user.lastMessage && user.lastMessage.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  
  return (
    <div className="w-full bg-white dark:bg-zinc-950 flex flex-col h-full relative overflow-hidden">
      <header className="flex-shrink-0 flex flex-col p-5 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl z-20 sticky top-0 border-b border-gray-100 dark:border-zinc-900/80">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">Chats</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="flex h-1.5 w-1.5 rounded-full bg-secondary"></span>
              <p className="text-[9px] text-gray-400 dark:text-zinc-500 font-bold uppercase tracking-[0.2em]">Active Realm</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <motion.button 
              onClick={() => {
                setShowSearch(prev => !prev);
                if (showSearch) setSearchQuery('');
              }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="p-2.5 rounded-xl text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all"
            >
              <Search className="w-5 h-5 stroke-[2.2]" />
            </motion.button>
            <div className="relative" ref={menuRef}>
              <motion.button 
                onClick={() => setMenuOpen(prev => !prev)} 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-2.5 rounded-xl text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all"
              >
                <MoreVertical className="w-5 h-5 stroke-[2.2]" />
              </motion.button>
              <AnimatePresence>
                {isMenuOpen && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    className="absolute right-0 mt-3 w-52 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-2xl rounded-2xl shadow-2xl z-50 py-2 border border-gray-100 dark:border-zinc-800/80 overflow-hidden"
                  >
                    <button 
                      onClick={() => {onNewGroup(); setMenuOpen(false);}} 
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white transition-all text-left"
                    >
                      <Users2 className="w-4 h-4 stroke-[2]" /> New group
                    </button>
                    <button 
                      onClick={() => {onNewCommunity(); setMenuOpen(false);}} 
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white transition-all text-left"
                    >
                      <Sparkles className="w-4 h-4 stroke-[2]" /> New community
                    </button>
                    <button 
                      onClick={() => {onAddNewContact(); setMenuOpen(false);}} 
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white transition-all text-left"
                    >
                      <UserPlus className="w-4 h-4 stroke-[2]" /> New contact
                    </button>
                    <hr className="my-1.5 border-gray-100 dark:border-zinc-800" />
                    <button 
                      onClick={() => {onShowProfile(); setMenuOpen(false);}} 
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white transition-all text-left"
                    >
                      <User className="w-4 h-4 stroke-[2]" /> My profile
                    </button>
                    <button 
                      onClick={() => {onShowSettings(); setMenuOpen(false);}} 
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-primary hover:text-white transition-all text-left"
                    >
                      <Settings className="w-4 h-4 stroke-[2]" /> Settings
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Real-time elegant Search bar */}
        <AnimatePresence>
          {showSearch && (
            <motion.div 
              initial={{ height: 0, opacity: 0, marginTop: 0 }}
              animate={{ height: 'auto', opacity: 1, marginTop: 12 }}
              exit={{ height: 0, opacity: 0, marginTop: 0 }}
              className="overflow-hidden"
            >
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400 dark:text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search chats, senders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-xs bg-gray-50 dark:bg-zinc-800/50 border border-transparent dark:border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white dark:focus:bg-zinc-900 transition-all font-medium text-gray-900 dark:text-gray-100"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      
      <div className="flex-grow overflow-y-auto px-4 pb-28 pt-2 scrollbar-hide">
        {filteredUsers.length > 0 ? (
          filteredUsers.map((user) => (
            <ChatListItem
              key={user.id}
              user={user}
              isSelected={selectedUser?.id === user.id}
              onSelect={() => onSelectUser(user)}
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-xs text-gray-400 dark:text-zinc-500 font-bold">No chats match search query</p>
          </div>
        )}
      </div>

      {/* Floating Action Buttons with high-fidelity effects */}
      <div className="absolute bottom-24 right-6 flex flex-col items-center space-y-3.5 z-30">
        <motion.button
          onClick={onAIStart}
          whileHover={{ scale: 1.15, y: -2 }}
          whileTap={{ scale: 0.9 }}
          className="relative bg-gradient-to-tr from-primary to-blue-600 text-white rounded-2xl p-4 shadow-[0_10px_30px_rgba(10,132,255,0.4)] transition-all group border border-white/20"
        >
          <div className="absolute -inset-1.5 bg-gradient-to-tr from-primary to-blue-500 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-all"></div>
          <Sparkles className="w-5.5 h-5.5 relative z-10 stroke-[2.2] animate-pulse" />
        </motion.button>

        <motion.button
          onClick={onAddNewContact}
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          className="bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl text-primary rounded-2xl p-4 shadow-[0_10px_25px_rgba(0,0,0,0.1)] border border-gray-100 dark:border-zinc-850 hover:bg-white dark:hover:bg-zinc-800 transition-all"
        >
          <Plus className="w-5.5 h-5.5 stroke-[2.2]" />
        </motion.button>
      </div>
    </div>
  );
};
