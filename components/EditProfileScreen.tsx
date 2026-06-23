
import React, { useState } from 'react';
import { User } from '../types.ts';
import { 
  ArrowLeftIcon, 
  CameraIcon, 
  CheckIcon, 
  InstagramIcon, 
  TwitterIcon, 
  GithubIcon,
  CloseIcon,
  PlusIcon
} from './icons.tsx';

interface EditProfileScreenProps {
  user: User;
  onSave: (updatedUser: User) => void;
  onBack: () => void;
}

export const EditProfileScreen: React.FC<EditProfileScreenProps> = ({ user, onSave, onBack }) => {
  const [name, setName] = useState(user.name);
  const [status, setStatus] = useState(user.status || '');
  const [avatar, setAvatar] = useState(user.avatar);
  const [phone, setPhone] = useState(user.phone || '');
  const [frame, setFrame] = useState<User['frame']>(user.frame || 'none');
  const [socialLinks, setSocialLinks] = useState(user.socialLinks || []);

  const handleSave = () => {
    onSave({ ...user, name, status, avatar, phone, frame, socialLinks });
  };

  const handleAvatarChange = () => {
    const newSeed = Math.random().toString(36).substring(7);
    setAvatar(`https://picsum.photos/seed/${newSeed}/200/200`);
  };

  const addSocial = (platform: string) => {
    if (!socialLinks.find(l => l.platform === platform)) {
        setSocialLinks([...socialLinks, { platform, url: `https://${platform}.com/user` }]);
    }
  };

  const removeSocial = (platform: string) => {
    setSocialLinks(socialLinks.filter(l => l.platform !== platform));
  };

  const frameOptions: { id: User['frame']; color: string }[] = [
    { id: 'none', color: 'bg-gray-200' },
    { id: 'gold', color: 'bg-amber-400' },
    { id: 'neon', color: 'bg-primary' },
    { id: 'cyber', color: 'bg-pink-500' }
  ];

  const frameClasses = {
      none: 'border-transparent',
      gold: 'border-amber-400',
      neon: 'border-primary',
      cyber: 'border-pink-500'
  };

  return (
    <div className="w-full h-full bg-gray-50 dark:bg-zinc-900 flex flex-col font-sans overflow-hidden">
      <header className="flex-shrink-0 flex items-center p-4 bg-white dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700">
        <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700" aria-label="Back">
          <ArrowLeftIcon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
        </button>
        <h1 className="text-xl font-semibold ml-4 text-gray-900 dark:text-white">Edit Profile</h1>
        <button onClick={handleSave} className="ml-auto p-2.5 bg-primary text-white rounded-xl shadow-lg hover:bg-blue-600 transition-all active:scale-90" aria-label="Save changes">
          <CheckIcon className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-grow overflow-y-auto p-6 space-y-8 pb-24">
        <section className="flex flex-col items-center">
            <div className="relative mb-6">
                <div className={`w-32 h-32 rounded-full p-1 border-4 ${frameClasses[frame || 'none']} transition-all duration-300 shadow-xl ring-1 ring-black/5`}>
                    <img src={avatar} alt="Profile" className="w-full h-full rounded-full object-cover" />
                </div>
                <button
                    onClick={handleAvatarChange}
                    className="absolute bottom-0 right-0 bg-primary text-white w-10 h-10 rounded-full flex items-center justify-center shadow-lg hover:bg-blue-600 transition border-2 border-white dark:border-zinc-900 active:scale-90"
                    aria-label="Change profile picture"
                >
                    <CameraIcon className="w-5 h-5" />
                </button>
            </div>

            <div className="w-full max-w-sm">
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-3 ml-1">
                    Profile Frame
                </label>
                <div className="flex justify-between p-1 bg-white dark:bg-zinc-800 rounded-2xl border border-gray-200 dark:border-zinc-700 shadow-sm">
                    {frameOptions.map((opt) => (
                        <button
                            key={opt.id}
                            onClick={() => setFrame(opt.id)}
                            className={`flex-1 py-2 flex items-center justify-center rounded-xl transition-all ${frame === opt.id ? 'bg-gray-100 dark:bg-zinc-700 shadow-inner' : 'hover:bg-gray-50 dark:hover:bg-zinc-700/50'}`}
                        >
                            <div className={`w-6 h-6 rounded-full ${opt.color} ${frame === opt.id ? 'scale-110 ring-2 ring-white dark:ring-zinc-600' : 'opacity-60 scale-75'}`}></div>
                        </button>
                    ))}
                </div>
            </div>
        </section>
        
        <section className="w-full max-w-sm mx-auto space-y-4">
          <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2 ml-1">Basic Details</label>
          <div className="space-y-4">
            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 font-bold ml-1">NAME</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition text-gray-800 dark:text-gray-200 shadow-sm"
                placeholder="Username"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 font-bold ml-1">PHONE</span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition text-gray-800 dark:text-gray-200 shadow-sm"
                placeholder="+1 234 567 890"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 font-bold ml-1">STATUS</span>
              <textarea
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                rows={2}
                className="w-full px-4 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition text-gray-800 dark:text-gray-200 shadow-sm resize-none"
                placeholder="Hey there! I am using ChatFly."
              />
            </div>
          </div>
        </section>

        <section className="w-full max-w-sm mx-auto space-y-4">
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-2 ml-1">Social Connect</label>
            <div className="space-y-2">
                {socialLinks.map((link, idx) => (
                    <div key={idx} className="flex items-center bg-white dark:bg-zinc-800 p-3 rounded-xl border border-gray-100 dark:border-zinc-700 shadow-sm group">
                        <div className="text-primary mr-3">
                            {link.platform === 'instagram' && <InstagramIcon className="w-5 h-5" />}
                            {link.platform === 'twitter' && <TwitterIcon className="w-5 h-5" />}
                            {link.platform === 'github' && <GithubIcon className="w-5 h-5" />}
                        </div>
                        <input 
                            type="text" 
                            value={link.url} 
                            onChange={(e) => {
                                const newLinks = [...socialLinks];
                                newLinks[idx].url = e.target.value;
                                setSocialLinks(newLinks);
                            }}
                            className="flex-grow bg-transparent text-sm text-gray-600 dark:text-gray-300 focus:outline-none"
                        />
                        <button onClick={() => removeSocial(link.platform)} className="text-gray-300 hover:text-red-500 transition-colors">
                            <CloseIcon className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
            
            <div className="flex space-x-2 pt-2">
                <button 
                    onClick={() => addSocial('instagram')}
                    className="flex-1 flex items-center justify-center p-2 rounded-xl bg-pink-50 dark:bg-pink-900/20 text-pink-500 hover:bg-pink-100 transition-colors active:scale-95"
                >
                    <InstagramIcon className="w-5 h-5 mr-1" /> <PlusIcon className="w-3 h-3" />
                </button>
                <button 
                    onClick={() => addSocial('twitter')}
                    className="flex-1 flex items-center justify-center p-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-400 hover:bg-blue-100 transition-colors active:scale-95"
                >
                    <TwitterIcon className="w-5 h-5 mr-1" /> <PlusIcon className="w-3 h-3" />
                </button>
                <button 
                    onClick={() => addSocial('github')}
                    className="flex-1 flex items-center justify-center p-2 rounded-xl bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 transition-colors active:scale-95"
                >
                    <GithubIcon className="w-5 h-5 mr-1" /> <PlusIcon className="w-3 h-3" />
                </button>
            </div>
        </section>
      </main>
    </div>
  );
};
