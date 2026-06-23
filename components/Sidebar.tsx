import React from 'react';
import { motion } from 'motion/react';
import { MessageSquare, Flame, Users, Phone, LogOut } from 'lucide-react';
import { NavItem } from '../types';
import { AppLogo } from './icons';

interface SidebarProps {
  activeItem: NavItem;
  onItemClick: (item: NavItem) => void;
  onLogout: () => void;
}

const NavButton: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className="relative w-full flex flex-col items-center justify-center py-3.5 rounded-2xl cursor-pointer select-none focus:outline-none group transition-all"
    aria-label={label}
  >
    {isActive && (
      <motion.div
        layoutId="activeSidebarTabBackground"
        className="absolute inset-x-1.5 inset-y-0.5 bg-gradient-to-b from-primary/15 to-primary/5 dark:from-primary/20 dark:to-primary/10 border border-primary/20 dark:border-primary/30 rounded-2xl -z-10 shadow-[0_4px_12px_rgba(10,132,255,0.15)]"
        transition={{ type: 'spring', stiffness: 350, damping: 26 }}
      />
    )}

    <motion.div
      className={`p-1 rounded-xl transition-colors ${
        isActive 
          ? 'text-primary' 
          : 'text-gray-400 dark:text-zinc-500 group-hover:text-gray-600 dark:group-hover:text-zinc-300'
      }`}
      animate={{
        scale: isActive ? 1.08 : 1,
      }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.94 }}
    >
      <Icon className="w-5.5 h-5.5 stroke-[2.2]" />
    </motion.div>
    <span 
      className={`text-[10px] font-bold tracking-wider mt-1 transition-colors ${
        isActive 
          ? 'text-primary font-black' 
          : 'text-gray-400 dark:text-zinc-500 font-medium group-hover:text-gray-600 dark:group-hover:text-zinc-400'
      }`}
    >
      {label}
    </span>
  </button>
);

export const Sidebar: React.FC<SidebarProps> = ({ activeItem, onItemClick, onLogout }) => {
  return (
    <div className="hidden md:flex w-24 bg-white dark:bg-zinc-900 border-r border-gray-100 dark:border-zinc-800/80 flex-col items-center py-6 justify-between flex-shrink-0">
      <div className="space-y-8 flex flex-col items-center w-full">
        <AppLogo />
        <nav className="space-y-3 w-full px-2 relative">
          <NavButton 
            label="Chats"
            icon={MessageSquare}
            isActive={activeItem === NavItem.CHATS}
            onClick={() => onItemClick(NavItem.CHATS)}
          />
          <NavButton 
            label="Updates"
            icon={Flame}
            isActive={activeItem === NavItem.UPDATES}
            onClick={() => onItemClick(NavItem.UPDATES)}
          />
          <NavButton 
            label="Groups"
            icon={Users}
            isActive={activeItem === NavItem.COMMUNITIES}
            onClick={() => onItemClick(NavItem.COMMUNITIES)}
          />
          <NavButton 
            label="Calls"
            icon={Phone}
            isActive={activeItem === NavItem.CALLS}
            onClick={() => onItemClick(NavItem.CALLS)}
          />
        </nav>
      </div>

      <motion.button 
        onClick={onLogout}
        className="p-3 text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 transition-colors rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20"
        aria-label="Logout"
        whileHover={{ scale: 1.08, rotate: -3 }}
        whileTap={{ scale: 0.94 }}
      >
        <LogOut className="w-5.5 h-5.5 stroke-[2.2]" />
      </motion.button>
    </div>
  );
};
