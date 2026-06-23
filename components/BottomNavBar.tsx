import React from 'react';
import { motion } from 'motion/react';
import { MessageSquare, Flame, ShieldAlert, Phone, Users } from 'lucide-react';
import { NavItem } from '../types';

interface BottomNavBarProps {
  activeItem: NavItem;
  onItemClick: (item: NavItem) => void;
}

const NavButton: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className="relative flex flex-col items-center justify-center h-full flex-1 cursor-pointer select-none focus:outline-none group"
    aria-label={label}
  >
    {/* Sliding Active Pill Background */}
    {isActive && (
      <motion.div
        layoutId="activeTabBackground"
        className="absolute inset-x-2 inset-y-1 bg-gradient-to-r from-primary/15 to-primary/5 dark:from-primary/20 dark:to-primary/10 border border-primary/20 dark:border-primary/30 rounded-2xl -z-10 shadow-[0_4px_12px_rgba(10,132,255,0.15)]"
        transition={{ type: 'spring', stiffness: 350, damping: 26 }}
      />
    )}

    {/* Elegant Icon Container with micro-scale bouncing */}
    <motion.div
      className={`p-1.5 rounded-xl transition-colors duration-200 ${
        isActive 
          ? 'text-primary' 
          : 'text-gray-400 dark:text-zinc-500 group-hover:text-gray-600 dark:group-hover:text-zinc-300'
      }`}
      animate={{
        scale: isActive ? 1.08 : 1,
        y: isActive ? -1 : 0
      }}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.94 }}
    >
      <Icon className="w-5.5 h-5.5 stroke-[2.2]" />
    </motion.div>

    {/* Premium small capitalized indicator label */}
    <span 
      className={`text-[9px] font-bold tracking-wider uppercase transition-all duration-300 ${
        isActive 
          ? 'text-primary font-black mt-px opacity-100 scale-100' 
          : 'text-gray-400 dark:text-zinc-500 mt-px select-none group-hover:opacity-80'
      }`}
    >
      {label}
    </span>

    {/* Dot Active Indicator */}
    {isActive && (
      <motion.div
        layoutId="activeTabDot"
        className="absolute bottom-1.5 w-1 h-1 bg-primary rounded-full shadow-[0_0_8px_#0A84FF]"
        transition={{ type: 'spring', stiffness: 450, damping: 25 }}
      />
    )}
  </button>
);

export const BottomNavBar: React.FC<BottomNavBarProps> = ({ activeItem, onItemClick }) => {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md h-16 bg-white/75 dark:bg-zinc-900/80 backdrop-blur-2xl border border-gray-100 dark:border-zinc-800/80 shadow-[0_20px_50px_rgba(0,0,0,0.15)] rounded-2xl px-2 py-1 flex items-center justify-between">
      <nav className="flex items-center justify-between h-full w-full relative">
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
  );
};
