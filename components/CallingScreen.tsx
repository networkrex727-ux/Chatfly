import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, PhoneOff, Volume2, RotateCw, Camera } from 'lucide-react';
import { User } from '../types';
import { auth, db } from '../firebase.ts';
import { collection, addDoc } from 'firebase/firestore';

interface CallingScreenProps {
  user: User;
  type: 'voice' | 'video';
  onClose: () => void;
}

const CallControlButton: React.FC<{
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
  ariaLabel: string;
}> = ({ onClick, className = 'bg-white/10 hover:bg-white/20 hover:scale-110 border border-white/10', children, ariaLabel }) => (
  <motion.button
    onClick={onClick}
    whileHover={{ scale: 1.12 }}
    whileTap={{ scale: 0.9 }}
    className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white transition-all backdrop-blur-2xl shadow-xl shadow-black/10 cursor-pointer ${className}`}
    aria-label={ariaLabel}
  >
    {children}
  </motion.button>
);

export const CallingScreen: React.FC<CallingScreenProps> = ({ user, type, onClose }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);

  useEffect(() => {
    const persistCallLog = async () => {
      const current = auth.currentUser;
      if (!current) return;
      try {
        await addDoc(collection(db, 'calls'), {
          callerUid: current.uid,
          callerName: current.displayName || current.email?.split('@')[0] || 'Me',
          receiverUid: user.id,
          receiverName: user.name,
          receiverAvatar: user.avatar,
          type: type,
          timestamp: new Date().toISOString()
        });
      } catch (err) {
        console.error("Failed to persist call metadata", err);
      }
    };
    persistCallLog();
  }, [user.id, type]);

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-between p-8 bg-zinc-950 text-white overflow-hidden"
      >
        {/* Immersive Glass Background Overlay */}
        <div className="absolute inset-0 z-0">
          <img src={user.avatar} alt={user.name} className="w-full h-full object-cover scale-110 blur-3xl opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-zinc-950/80 to-zinc-950"></div>
        </div>

        {/* Top Dialer Specs (Modern iOS/FaceTime Design) */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="z-10 text-center mt-16"
        >
          <span className="text-[10px] font-black text-primary uppercase tracking-[0.25em] bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
            {type === 'video' ? 'HD VIDEO CALL' : 'ENCRYPTED AUDIO CALL'}
          </span>
          <h1 className="text-4xl font-extrabold text-white mt-4 tracking-tight">{user.name}</h1>
          <p className="text-sm text-gray-400 mt-2 font-medium">Calling...</p>
        </motion.div>

        {/* Pulsing Physics dial ring (Ultra-Aesthetic) */}
        <div className="z-10 flex flex-col items-center relative my-auto">
          {/* Ripple Waves */}
          <motion.div 
            animate={{ scale: [1, 2.2], opacity: [0.35, 0] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: "easeOut" }}
            className="absolute w-36 h-36 bg-primary/20 rounded-full"
          />
          <motion.div 
            animate={{ scale: [1, 1.8], opacity: [0.25, 0] }}
            transition={{ repeat: Infinity, duration: 2.2, delay: 0.7, ease: "easeOut" }}
            className="absolute w-36 h-36 bg-primary/25 rounded-full"
          />
          <motion.div 
            animate={{ scale: [1, 1.4], opacity: [0.15, 0] }}
            transition={{ repeat: Infinity, duration: 2.2, delay: 1.4, ease: "easeOut" }}
            className="absolute w-36 h-36 bg-blue-500/20 rounded-full"
          />

          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="relative"
          >
            <img 
              src={user.avatar} 
              alt={user.name} 
              className="w-36 h-36 rounded-[2.5rem] object-cover border-4 border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.4)] z-10 relative" 
            />
            {user.online && (
              <span className="absolute -bottom-1 -right-1 block h-5 w-5 bg-secondary rounded-full border-4 border-zinc-950 z-20"></span>
            )}
          </motion.div>
        </div>

        {/* Tactile iOS-Style Button controls */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="z-10 flex items-center justify-center gap-5 w-full max-w-sm pb-12"
        >
          <CallControlButton 
            onClick={() => setIsMuted(!isMuted)} 
            ariaLabel={isMuted ? "Unmute" : "Mute"}
            className={isMuted ? "bg-white text-zinc-950 border-white hover:bg-white" : ""}
          >
            {isMuted ? <MicOff className="w-6 h-6 text-zinc-950 stroke-[2.2]" /> : <Mic className="w-6 h-6 stroke-[2.2]" />}
          </CallControlButton>

          <CallControlButton 
            onClick={() => setIsSpeaker(!isSpeaker)} 
            ariaLabel="Toggle Speaker"
            className={isSpeaker ? "bg-white text-zinc-950 border-white hover:bg-white" : ""}
          >
            <Volume2 className={`w-6 h-6 stroke-[2.2] ${isSpeaker ? 'text-zinc-950' : ''}`} />
          </CallControlButton>

          {type === 'video' && (
            <CallControlButton 
              onClick={() => {}} 
              ariaLabel="Flip Camera"
            >
              <RotateCw className="w-6 h-6 stroke-[2.2]" />
            </CallControlButton>
          )}
          
          <CallControlButton 
            onClick={onClose} 
            className="bg-red-500 hover:bg-red-600 border-red-500 hover:shadow-red-500/30" 
            ariaLabel="End Call"
          >
            <PhoneOff className="w-6 h-6 stroke-[2.2]" />
          </CallControlButton>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
