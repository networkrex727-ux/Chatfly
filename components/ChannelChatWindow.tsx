
import React, { useState, useEffect, useRef } from 'react';
import { User, Message, MessageSender } from '../types';
import { MessageBubble } from './MessageBubble';
import { 
  ArrowLeftIcon, 
  ThreeDotsVerticalIcon, 
  SpeakerIcon,
  MicOffIcon,
  CheckIcon
} from './icons';

interface Channel {
    id: number;
    name: string;
    avatar: string;
    subscribers: string;
    description: string;
    messages: Message[];
}

interface ChannelChatWindowProps {
  channel: Channel;
  onBack: () => void;
}

export const ChannelChatWindow: React.FC<ChannelChatWindowProps> = ({ channel, onBack }) => {
  const [isMuted, setIsMuted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [channel.messages]);

  return (
    <div className="w-full flex-grow h-full flex flex-col bg-gray-50 dark:bg-zinc-900 overflow-hidden animate-in slide-in-from-right duration-300">
      <header className="flex items-center p-4 bg-white dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700 z-10 shadow-sm">
        <button onClick={onBack} className="mr-2 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700">
            <ArrowLeftIcon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
        </button>
        <img src={channel.avatar} alt={channel.name} className="w-10 h-10 rounded-xl object-cover shadow-sm" />
        <div className="ml-4 flex-grow min-w-0">
          <div className="flex items-center">
            <h2 className="font-bold text-lg text-gray-900 dark:text-white truncate">{channel.name}</h2>
            <CheckIcon className="w-4 h-4 ml-1 text-primary fill-current" />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">{channel.subscribers} subscribers</p>
        </div>
        <button className="p-2 text-gray-500 dark:text-gray-400">
            <ThreeDotsVerticalIcon className="w-6 h-6"/>
        </button>
      </header>

      <main className="flex-grow p-4 overflow-y-auto bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] dark:opacity-90">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="bg-blue-50 dark:bg-primary/10 p-4 rounded-2xl text-center border border-primary/10">
            <p className="text-sm text-gray-600 dark:text-gray-300">This is an official channel. Only admins can post.</p>
          </div>
          {channel.messages.map((msg) => (
            <div key={msg.id} className="flex justify-start">
               <MessageBubble message={{...msg, sender: MessageSender.BOT}} />
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="bg-white dark:bg-zinc-800 p-4 border-t border-gray-200 dark:border-zinc-700 flex justify-center">
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className={`flex items-center space-x-2 px-8 py-2.5 rounded-full font-bold transition-all transform active:scale-95 ${
            isMuted 
              ? 'bg-gray-200 dark:bg-zinc-700 text-gray-600 dark:text-gray-300' 
              : 'bg-primary/10 text-primary border border-primary/20'
          }`}
        >
          {isMuted ? <MicOffIcon className="w-5 h-5" /> : <SpeakerIcon className="w-5 h-5" />}
          <span>{isMuted ? 'UNMUTE' : 'MUTE'}</span>
        </button>
      </footer>
    </div>
  );
};
