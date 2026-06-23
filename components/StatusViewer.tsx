import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, MoreVertical, Eye } from 'lucide-react';

interface Status {
    id: number;
    name: string;
    avatar: string;
    media: string[];
    time: string;
    isOwn?: boolean;
    views?: number;
}

interface StatusViewerProps {
  status: Status;
  onClose: () => void;
}

export const StatusViewer: React.FC<StatusViewerProps> = ({ status, onClose }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [showViews, setShowViews] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isVideo = (url: string) => {
    return url.includes('data:video') || url.toLowerCase().match(/\.(mp4|webm|mov|ogg)$/);
  };

  useEffect(() => {
    let timer: any;
    
    if (isVideo(status.media[currentIdx])) {
        const video = videoRef.current;
        if (video) {
            video.currentTime = 0;
            video.play().catch(e => console.warn("Auto-play blocked:", e));
            
            timer = setInterval(() => {
                const currentProgress = (video.currentTime / video.duration) * 100;
                setProgress(currentProgress);
                if (video.ended) {
                    handleNext();
                }
            }, 100);
        }
    } else {
        timer = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 100) {
                handleNext();
                return 100;
            }
            return prev + 1;
          });
        }, 50);
    }

    return () => clearInterval(timer);
  }, [currentIdx, status.media.length]);

  const handleNext = () => {
    if (currentIdx < status.media.length - 1) {
      setCurrentIdx(currentIdx + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx(currentIdx - 1);
      setProgress(0);
    }
  };

  const currentMedia = status.media[currentIdx];

  return (
    <div className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col items-center justify-center font-sans">
      <div className="absolute inset-0 select-none overflow-hidden bg-black flex items-center justify-center">
        {isVideo(currentMedia) ? (
            <video 
                ref={videoRef}
                src={currentMedia}
                className="w-full h-full object-contain"
                playsInline
                autoPlay
                muted={false}
            />
        ) : (
            <img 
                src={currentMedia} 
                alt="Status" 
                className="w-full h-full object-contain animate-in fade-in zoom-in-95 duration-350" 
            />
        )}
        
        <div className="absolute inset-0 flex z-10">
            <div className="w-1/3 h-full cursor-pointer" onClick={handlePrev}></div>
            <div className="w-2/3 h-full cursor-pointer" onClick={handleNext}></div>
        </div>
      </div>

      <div className="absolute top-0 left-0 right-0 p-4 z-20 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex space-x-1.5 mb-4">
          {status.media.map((_, idx) => (
            <div key={idx} className="h-1 flex-grow bg-white/20 rounded-full overflow-hidden">
                <div 
                    className={`h-full bg-white transition-all ${isVideo(status.media[idx]) ? 'duration-100 ease-linear' : 'duration-75 ease-linear'}`}
                    style={{ width: idx === currentIdx ? `${progress}%` : idx < currentIdx ? '100%' : '0%' }}
                ></div>
            </div>
          ))}
        </div>
        
        <div className="flex items-center justify-between">
            <div className="flex items-center">
                <motion.button 
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose} 
                    className="p-2 -ml-2 mr-2 text-white"
                >
                    <X className="w-6 h-6 stroke-[2.2]" />
                </motion.button>
                <img src={status.avatar} alt={status.name} className="w-10 h-10 rounded-[1.25rem] object-cover border border-white/20 shadow-lg" />
                <div className="ml-3">
                    <p className="text-white font-bold text-sm tracking-tight">{status.name}</p>
                    <p className="text-white/60 text-[10px] uppercase font-bold tracking-wider">{status.time}</p>
                </div>
            </div>
            <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-2 text-white/80"
            >
                <MoreVertical className="w-5.5 h-5.5 stroke-[2.2]" />
            </motion.button>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-6 z-20 bg-gradient-to-t from-black/80 to-transparent flex flex-col items-center">
        {status.isOwn ? (
           <motion.button 
                onClick={() => setShowViews(true)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="flex flex-col items-center text-white/80 hover:text-white transition-colors cursor-pointer"
           >
                <Eye className="w-6 h-6 mb-1.5 stroke-[2.2]" />
                <span className="text-xs font-black">{status.views}</span>
                <p className="text-[9px] uppercase tracking-[0.2em] font-black mt-1">Seen by</p>
           </motion.button>
        ) : (
            <div className="w-full max-w-lg flex items-center bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-4 py-2">
                <input 
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply to status..."
                    className="flex-grow bg-transparent text-sm text-white placeholder-white/50 focus:outline-none py-2 px-2"
                />
                <motion.button 
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-2.5 bg-white text-zinc-950 rounded-xl shadow-lg cursor-pointer"
                >
                    <Send className="w-4.5 h-4.5 stroke-[2.2]" />
                </motion.button>
            </div>
        )}
      </div>

      <AnimatePresence>
        {showViews && (
            <motion.div 
               initial={{ opacity: 0, y: '100%' }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: '100%' }}
               transition={{ type: 'spring', damping: 25, stiffness: 220 }}
               className="absolute inset-x-0 bottom-0 z-50 bg-white dark:bg-zinc-900 rounded-t-[2.5rem] p-6 shadow-2xl max-h-[50vh] overflow-y-auto"
            >
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold dark:text-white">Viewed by {status.views}</h3>
                    <motion.button 
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setShowViews(false)} 
                      className="p-2 bg-gray-150 dark:bg-zinc-800 rounded-full text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      <X className="w-5 h-5 stroke-[2.2]"/>
                    </motion.button>
                </div>
                <div className="space-y-4">
                    {[1,2,3,4,5].map(i => (
                        <div key={i} className="flex items-center space-x-3">
                            <img src={`https://picsum.photos/seed/${i}/100/100`} className="w-10 h-10 rounded-xl" />
                            <div>
                                <p className="font-bold text-sm dark:text-white">Friend {i}</p>
                                <p className="text-xs text-gray-400">Viewed at 10:4{i} AM</p>
                            </div>
                        </div>
                    ))}
                    <p className="text-center text-xs text-gray-400 py-4 font-bold">And {status.views! - 5} more...</p>
                </div>
            </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
