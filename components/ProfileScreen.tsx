
import React, { useContext } from 'react';
import { User } from '../types';
import { 
  UserIcon, 
  ArrowLeftIcon, 
  InstagramIcon, 
  TwitterIcon, 
  GithubIcon,
  PhoneIcon,
  ChatBubbleIcon,
  LogOutIcon
} from './icons';
import { ThemeContext } from '../contexts/ThemeContext';

interface ProfileScreenProps {
    user: User;
    onLogout?: () => void;
    onBack: () => void;
    onEditProfile?: () => void;
    onStartChat?: (user: User) => void;
    isOwnProfile?: boolean;
}

const SocialIcon: React.FC<{ platform: string; url: string }> = ({ platform, url }) => {
    const renderIcon = () => {
        switch (platform.toLowerCase()) {
            case 'instagram': return <InstagramIcon className="w-5 h-5" />;
            case 'twitter': return <TwitterIcon className="w-5 h-5" />;
            case 'github': return <GithubIcon className="w-5 h-5" />;
            default: return null;
        }
    };

    return (
        <a 
            href={url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="p-2 rounded-full bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-gray-300 hover:bg-primary hover:text-white transition-all transform hover:scale-110"
        >
            {renderIcon()}
        </a>
    );
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ user, onLogout, onBack, onEditProfile, onStartChat, isOwnProfile = true }) => {
    const { theme, setTheme } = useContext(ThemeContext);
    
    const handleThemeChange = () => {
        setTheme(theme === 'light' ? 'dark' : 'light');
    };

    const frameClasses = {
        none: 'border-transparent',
        gold: 'border-amber-400 ring-4 ring-amber-400/20',
        neon: 'border-primary ring-4 ring-primary/30 shadow-[0_0_15px_rgba(10,132,255,0.5)]',
        cyber: 'border-pink-500 ring-4 ring-pink-500/20 shadow-[0_0_15px_rgba(236,72,153,0.5)]'
    };

    return (
        <div className="w-full h-full bg-gray-50 dark:bg-zinc-900 p-4 md:p-8 overflow-y-auto animate-in fade-in slide-in-from-right-4 duration-300">
             <header className="flex items-center mb-4 md:mb-8">
                <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-zinc-700" aria-label="Go back">
                    <ArrowLeftIcon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                </button>
                <h1 className="text-xl md:text-3xl font-bold ml-4 text-gray-900 dark:text-white">
                    {isOwnProfile ? 'Profile & Settings' : `${user.name}'s Profile`}
                </h1>
            </header>
            
            <div className="bg-white dark:bg-zinc-800 p-6 rounded-2xl shadow-sm mb-6 border border-gray-100 dark:border-zinc-700">
                <div className="flex flex-col md:flex-row items-center">
                    <div className="relative mb-4 md:mb-0">
                        <img 
                            src={user.avatar} 
                            alt="Profile" 
                            className={`w-24 h-24 rounded-full object-cover border-4 ${frameClasses[user.frame || 'none']}`}
                        />
                    </div>
                    <div className="md:ml-6 text-center md:text-left flex-grow">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h2>
                        <p className="text-gray-500 dark:text-gray-400 italic mb-2">"{user.status || 'No status'}"</p>
                        
                        <div className="flex justify-center md:justify-start items-center space-x-3 mt-3">
                            {user.socialLinks?.map((link, idx) => (
                                <SocialIcon key={idx} platform={link.platform} url={link.url} />
                            ))}
                        </div>
                    </div>
                    {isOwnProfile ? (
                        <div className="flex flex-col space-y-2 mt-4 md:mt-0 md:ml-auto">
                            <button 
                                onClick={onEditProfile}
                                className="bg-primary text-white px-6 py-2 rounded-xl text-sm font-semibold hover:bg-blue-600 transition shadow-md active:scale-95"
                            >
                                Edit Profile
                            </button>
                            <button 
                                onClick={onLogout}
                                className="flex items-center justify-center space-x-2 text-red-500 text-sm font-semibold hover:bg-red-50 p-2 rounded-lg transition"
                            >
                                <LogOutIcon className="w-4 h-4" />
                                <span>Logout</span>
                            </button>
                        </div>
                    ) : (
                        <div className="flex space-x-3 mt-4 md:mt-0 md:ml-auto">
                            <button 
                                onClick={() => onStartChat?.(user)}
                                className="bg-primary text-white p-3 rounded-xl shadow-md hover:bg-blue-600 transition active:scale-95"
                            >
                                <ChatBubbleIcon className="w-5 h-5" />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-zinc-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Info</h3>
                    <ul className="space-y-4 text-gray-700 dark:text-gray-300">
                        {!isOwnProfile && (
                            <li className="flex justify-between items-center">
                                <span className="flex items-center"><UserIcon className="w-4 h-4 mr-2 opacity-50"/> Username</span> 
                                <span className="text-gray-500 dark:text-gray-400 text-sm">@{user.name.toLowerCase().replace(/\s+/g, '_')}</span>
                            </li>
                        )}
                        <li className="flex justify-between items-center">
                            <span className="flex items-center"><PhoneIcon className="w-4 h-4 mr-2 opacity-50"/> Phone</span> 
                            <span className="text-gray-500 dark:text-gray-400 text-sm">{user.phone || 'Private'}</span>
                        </li>
                    </ul>
                </div>
                
                <div className="bg-white dark:bg-zinc-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-700">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Style</h3>
                     <ul className="space-y-3 text-gray-700 dark:text-gray-300">
                        {isOwnProfile && (
                            <li className="flex justify-between items-center">
                                <span>Dark Mode</span> 
                                <ToggleSwitch enabled={theme === 'dark'} onChange={handleThemeChange} />
                            </li>
                        )}
                        <li className="flex justify-between items-center">
                            <span>Badge / Frame</span>
                            <span className="text-sm font-medium uppercase text-primary">{user.frame || 'Standard'}</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

const ToggleSwitch: React.FC<{enabled: boolean, onChange: () => void}> = ({ enabled, onChange }) => {
    return (
        <button onClick={onChange} className={`w-11 h-6 rounded-full p-1 cursor-pointer transition-colors ${enabled ? 'bg-primary' : 'bg-gray-300 dark:bg-zinc-600'}`}>
            <div className={`w-4 h-4 rounded-full bg-white transform transition-transform ${enabled ? 'translate-x-5' : ''}`}></div>
        </button>
    )
}
