
import React, { useState } from 'react';
import { Message, MessageSender, GroundingSource } from '../types';
import { 
  FileIcon, 
  CheckIcon, 
  VideoIcon, 
  ArrowUpRightIcon, 
  HeartIcon, 
  ForwardIcon, 
  DownloadIcon,
  MaximizeIcon,
  CloseIcon
} from './icons';

interface MessageBubbleProps {
  message: Message;
  onForward?: (message: Message) => void;
  onLike?: (messageId: number) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onForward, onLike }) => {
  const [isLiked, setIsLiked] = useState(message.isLiked || false);
  const [showViewer, setShowViewer] = useState(false);
  const isUser = message.sender === MessageSender.USER;

  const handleLike = () => {
    setIsLiked(!isLiked);
    onLike?.(message.id);
  };

  const handleDownload = () => {
    if (!message.mediaUrl) return;
    const link = document.createElement('a');
    link.href = message.mediaUrl;
    link.download = message.fileName || `ChatFly_Media_${Date.now()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const MediaActions = () => (
    <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
      <button 
        onClick={(e) => { e.stopPropagation(); handleLike(); }} 
        className={`p-1.5 rounded-full backdrop-blur-md shadow-lg border border-white/20 transition-all active:scale-90 ${isLiked ? 'bg-red-500 text-white' : 'bg-white/30 text-white hover:bg-white/50'}`}
      >
        <HeartIcon className="w-4 h-4" />
      </button>
      <button 
        onClick={(e) => { e.stopPropagation(); onForward?.(message); }} 
        className="p-1.5 bg-white/30 backdrop-blur-md text-white rounded-full shadow-lg border border-white/20 hover:bg-white/50 transition-all active:scale-90"
      >
        <ForwardIcon className="w-4 h-4" />
      </button>
      <button 
        onClick={(e) => { e.stopPropagation(); handleDownload(); }} 
        className="p-1.5 bg-white/30 backdrop-blur-md text-white rounded-full shadow-lg border border-white/20 hover:bg-white/50 transition-all active:scale-90"
      >
        <DownloadIcon className="w-4 h-4" />
      </button>
      <button 
        onClick={(e) => { e.stopPropagation(); setShowViewer(true); }} 
        className="p-1.5 bg-white/30 backdrop-blur-md text-white rounded-full shadow-lg border border-white/20 hover:bg-white/50 transition-all active:scale-90"
      >
        <MaximizeIcon className="w-4 h-4" />
      </button>
    </div>
  );

  const FullMediaViewer = () => (
    <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 md:p-10 animate-in fade-in duration-300">
        <button 
            onClick={() => setShowViewer(false)}
            className="absolute top-6 right-6 p-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all z-50"
        >
            <CloseIcon className="w-8 h-8" />
        </button>
        
        <div className="w-full h-full flex items-center justify-center relative">
            {message.type === 'image' ? (
                <img src={message.mediaUrl} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" alt="Preview" />
            ) : (
                <video src={message.mediaUrl} controls autoPlay className="max-w-full max-h-full rounded-lg shadow-2xl" />
            )}
        </div>
        
        <div className="absolute bottom-10 flex space-x-4 bg-white/10 backdrop-blur-xl p-4 rounded-3xl border border-white/10">
            <button onClick={handleLike} className={`p-3 rounded-full transition-all ${isLiked ? 'text-red-500' : 'text-white'}`}><HeartIcon className="w-6 h-6" /></button>
            <button onClick={() => onForward?.(message)} className="p-3 text-white"><ForwardIcon className="w-6 h-6" /></button>
            <button onClick={handleDownload} className="p-3 text-white"><DownloadIcon className="w-6 h-6" /></button>
        </div>
    </div>
  );

  const renderContent = () => {
    switch (message.type) {
      case 'image':
        return (
          <div className="overflow-hidden rounded-xl relative group cursor-pointer" onClick={() => setShowViewer(true)}>
            <img src={message.mediaUrl} alt="Media" className="max-w-full h-auto object-cover transition-transform group-hover:scale-105" />
            <MediaActions />
            {message.text && <p className="p-2 text-sm">{message.text}</p>}
            {isLiked && <div className="absolute bottom-2 right-2 bg-white dark:bg-zinc-900 p-1 rounded-full shadow-md animate-in zoom-in"><HeartIcon className="w-3 h-3 text-red-500" /></div>}
          </div>
        );
      case 'video':
        return (
          <div className="overflow-hidden rounded-xl bg-black relative group cursor-pointer" onClick={() => setShowViewer(true)}>
            <video src={message.mediaUrl} className="max-w-full h-auto rounded-xl opacity-80" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none group-hover:scale-110 transition-transform">
                <div className="p-4 bg-white/20 backdrop-blur-lg rounded-full border border-white/30">
                    <VideoIcon className="w-8 h-8 text-white" />
                </div>
            </div>
            <MediaActions />
            {isLiked && <div className="absolute bottom-2 right-2 bg-white dark:bg-zinc-900 p-1 rounded-full shadow-md z-10 animate-in zoom-in"><HeartIcon className="w-3 h-3 text-red-500" /></div>}
          </div>
        );
      case 'file':
        return (
          <div className="flex items-center space-x-3 p-2 bg-black/5 dark:bg-white/5 rounded-xl group relative">
            <FileIcon className="w-8 h-8 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{message.fileName || 'Document.pdf'}</p>
              <p className="text-[10px] opacity-60 uppercase">{message.fileSize || '2.4 MB'}</p>
            </div>
            <button 
                onClick={handleDownload}
                className="opacity-0 group-hover:opacity-100 p-2 bg-primary text-white rounded-lg transition-all active:scale-90"
            >
                <DownloadIcon className="w-4 h-4" />
            </button>
          </div>
        );
      default:
        return (
          <div className="space-y-3">
            <p className="text-sm whitespace-pre-wrap">{message.text}</p>
            {message.sources && message.sources.length > 0 && (
              <div className="mt-3 pt-3 border-t border-black/10 dark:border-white/10">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-2">Sources:</p>
                <div className="flex flex-wrap gap-2">
                  {message.sources.map((source: GroundingSource, idx: number) => (
                    source.web && (
                      <a 
                        key={idx} 
                        href={source.web.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1 px-2 py-1 bg-black/5 dark:bg-white/5 rounded-md text-[10px] hover:bg-primary/10 hover:text-primary transition-colors max-w-full"
                      >
                        <span className="truncate">{source.web.title}</span>
                        <ArrowUpRightIcon className="w-2.5 h-2.5 flex-shrink-0" />
                      </a>
                    )
                  ))}
                </div>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <>
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
        <div className={`max-w-[85%] md:max-w-[75%] px-3.5 py-2.5 rounded-2xl shadow-sm ${
            isUser 
            ? 'bg-primary text-white rounded-br-none' 
            : 'bg-white dark:bg-zinc-800 text-gray-800 dark:text-gray-200 rounded-bl-none'
        }`}>
            {renderContent()}
            <div className="flex items-center justify-end space-x-1 mt-1 opacity-50">
            <span className="text-[9px] uppercase font-bold">{message.timestamp}</span>
            {isUser && <CheckIcon className="w-3 h-3" />}
            </div>
        </div>
        </div>
        {showViewer && <FullMediaViewer />}
    </>
  );
};
