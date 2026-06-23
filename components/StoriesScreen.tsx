import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
    ArrowLeft, 
    Search, 
    MoreVertical,
    Users,
    UserPlus,
    Compass,
    Smile,
    QrCode,
    User as UserIcon,
    Check,
    Send
} from 'lucide-react';
import { User } from '../types';

interface SelectContactScreenProps {
    onBack: () => void;
    onNewContact: () => void;
    onNewGroup: () => void;
    onNewCommunity: () => void;
    onSelectContact: (user: User) => void;
    onMultiForward?: (users: User[]) => void;
    isForwarding?: boolean;
    users: User[];
    currentUser: User;
}

const OptionItem: React.FC<{
    icon: React.ReactNode;
    text: string;
    onClick: () => void;
    secondaryIcon?: React.ReactNode;
}> = ({ icon, text, onClick, secondaryIcon }) => (
    <motion.li 
        onClick={onClick} 
        whileHover={{ x: 4, backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
        className="flex items-center p-3.5 cursor-pointer rounded-2xl transition-all hover:bg-gray-50 dark:hover:bg-zinc-900/60"
    >
        <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
            {icon}
        </div>
        <div className="flex-grow ml-4">
            <h3 className="font-bold text-gray-800 dark:text-gray-200 text-sm tracking-tight">{text}</h3>
        </div>
        {secondaryIcon && 
            <div className="text-gray-400 dark:text-zinc-500 mr-2">
                {secondaryIcon}
            </div>
        }
    </motion.li>
);

const ContactItem: React.FC<{ 
    user: User; 
    onSelect: () => void; 
    isYou?: boolean;
    isSelected?: boolean;
    isForwarding?: boolean;
}> = ({ user, onSelect, isYou, isSelected, isForwarding }) => (
    <motion.li 
        onClick={onSelect} 
        whileHover={{ scale: isSelected ? 0.98 : 1.01 }}
        whileTap={{ scale: 0.98 }}
        className={`flex items-center py-3 px-3 cursor-pointer rounded-2xl transition-all border ${
            isSelected 
                ? 'bg-primary/5 dark:bg-primary/20 border-primary/20' 
                : 'hover:bg-gray-50 dark:hover:bg-zinc-900/40 border-transparent'
        }`}
    >
        <div className="relative">
            { user.avatar ?
                <img src={user.avatar} alt={user.name} className={`w-11 h-11 rounded-xl object-cover border-2 transition-all ${isSelected ? 'border-primary scale-105 shadow-md shadow-primary/15' : 'border-transparent'}`} /> :
                <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center">
                    <UserIcon className="w-5 h-5 text-gray-500 dark:text-zinc-400 stroke-[2]"/>
                </div>
            }
            <AnimatePresence>
                {isSelected && (
                    <motion.div 
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        className="absolute -top-1.5 -right-1.5 bg-primary text-white rounded-full p-1.5 shadow-lg border-2 border-white dark:border-zinc-900"
                    >
                        <Check className="w-3 h-3 stroke-[3]" />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
        <div className="flex-grow ml-3.5 min-w-0">
            <h3 className={`font-bold text-sm truncate ${isSelected ? 'text-primary' : 'text-gray-800 dark:text-gray-250'}`}>
                {user.name} {isYou && '(You)'}
            </h3>
            <p className="text-xs text-gray-500 dark:text-zinc-500 truncate mt-0.5">{isYou ? 'Message yourself' : user.status}</p>
        </div>
    </motion.li>
);

export const SelectContactScreen: React.FC<SelectContactScreenProps> = ({ 
    onBack, onNewContact, onNewGroup, onNewCommunity, onSelectContact, onMultiForward, isForwarding, users, currentUser
}) => {
    const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showSearch, setShowSearch] = useState(false);

    const handleItemClick = (user: User) => {
        if (isForwarding) {
            if (selectedUsers.some(u => u.id === user.id)) {
                setSelectedUsers(prev => prev.filter(u => u.id !== user.id));
            } else {
                setSelectedUsers(prev => [...prev, user]);
            }
        } else {
            onSelectContact(user);
        }
    };

    const handleSendForward = () => {
        if (selectedUsers.length > 0) {
            onMultiForward?.(selectedUsers);
        }
    };

    const filteredUsers = users.filter(user => 
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.status && user.status.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full h-full bg-white dark:bg-zinc-950 flex flex-col relative overflow-hidden"
        >
            <header className="flex-shrink-0 flex flex-col p-4 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border-b border-gray-100 dark:border-zinc-900/80">
                <div className="flex items-center justify-between">
                    <div className="flex items-center">
                        <motion.button 
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={onBack} 
                            className="p-2 -ml-2 rounded-xl text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-850"
                        >
                            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
                        </motion.button>
                        <div className="ml-3">
                            <h2 className="text-lg font-black text-gray-900 dark:text-white tracking-tight">
                                {isForwarding ? 'Forward to' : 'Select contact'}
                            </h2>
                            <p className="text-[10px] text-gray-400 dark:text-zinc-500 font-bold uppercase tracking-widest">
                                {selectedUsers.length > 0 ? `${selectedUsers.length} selected` : `${users.length} contacts`}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-1">
                        <motion.button 
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => {
                                setShowSearch(!showSearch);
                                if (showSearch) setSearchQuery('');
                            }}
                            className="p-2.5 rounded-xl text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-850"
                        >
                            <Search className="w-5 h-5 stroke-[2.2]" />
                        </motion.button>
                        <motion.button 
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            className="p-2.5 rounded-xl text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-850"
                        >
                            <MoreVertical className="w-5 h-5 stroke-[2.2]" />
                        </motion.button>
                    </div>
                </div>

                <AnimatePresence>
                  {showSearch && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0, marginTop: 0 }}
                      animate={{ height: 'auto', opacity: 1, marginTop: 10 }}
                      exit={{ height: 0, opacity: 0, marginTop: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="relative">
                        <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400 dark:text-zinc-500" />
                        <input
                          type="text"
                          placeholder="Search contacts..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 text-xs bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white font-medium"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
            </header>

            <main className="flex-grow overflow-y-auto p-3 pb-28 scrollbar-hide">
                {!isForwarding && searchQuery === '' && (
                    <ul className="space-y-0.5 mb-5 border-b border-gray-100 dark:border-zinc-900 pb-4">
                        <OptionItem icon={<Users className="w-5 h-5 stroke-[2.2]"/>} text="New group" onClick={onNewGroup} />
                        <OptionItem icon={<UserPlus className="w-5 h-5 stroke-[2.2]"/>} text="New contact" onClick={onNewContact} secondaryIcon={<QrCode className="w-5 h-5" />} />
                        <OptionItem icon={<Compass className="w-5 h-5 stroke-[2.2]"/>} text="New community" onClick={onNewCommunity} />
                        <OptionItem icon={<Smile className="w-5 h-5 stroke-[2.2]"/>} text="Chat with AI" onClick={() => handleItemClick(users.find(u => u.id === '1')!)} />
                    </ul>
                )}
                
                <h3 className="px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-primary dark:text-secondary opacity-85">Contacts</h3>

                <ul className="space-y-1.5">
                    {currentUser && searchQuery === '' && (
                        <ContactItem 
                            user={currentUser} 
                            onSelect={() => handleItemClick(currentUser)} 
                            isYou={true} 
                            isSelected={selectedUsers.some(u => u.id === currentUser.id)}
                        />
                    )}
                    {filteredUsers.filter(u => u.id !== currentUser.id).map(user => (
                        <ContactItem 
                            key={user.id} 
                            user={user} 
                            onSelect={() => handleItemClick(user)}
                            isSelected={selectedUsers.some(u => u.id === user.id)}
                        />
                    ))}
                </ul>
            </main>

            {/* Premium Forwarding Floating Overlay bar */}
            <AnimatePresence>
                {isForwarding && selectedUsers.length > 0 && (
                    <motion.div 
                        initial={{ opacity: 0, y: 30, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 30, scale: 0.95 }}
                        className="absolute bottom-6 inset-x-4 z-50"
                    >
                        <motion.button 
                            onClick={handleSendForward}
                            whileHover={{ scale: 1.02, y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            className="w-full bg-gradient-to-r from-primary to-blue-600 text-white p-4 rounded-[2rem] shadow-2xl shadow-primary/35 flex items-center justify-between border border-white/20 cursor-pointer"
                        >
                            <div className="flex -space-x-2.5 overflow-hidden ml-1">
                                {selectedUsers.slice(0, 3).map((u, i) => (
                                    <img key={u.id} src={u.avatar} className="w-8 h-8 rounded-full border-2 border-primary object-cover shadow-sm" />
                                ))}
                                {selectedUsers.length > 3 && (
                                    <div className="w-8 h-8 rounded-full bg-blue-500 border-2 border-primary flex items-center justify-center text-[9px] font-black">
                                        +{selectedUsers.length - 3}
                                    </div>
                                )}
                            </div>
                            <span className="font-extrabold text-xs uppercase tracking-widest text-center flex-grow pr-4">
                                Forward to {selectedUsers.length} {selectedUsers.length === 1 ? 'Recipient' : 'Recipients'}
                            </span>
                            <div className="bg-white/20 p-2 rounded-xl shadow-inner">
                                <Send className="w-4 h-4 stroke-[2.2]" />
                            </div>
                        </motion.button>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
