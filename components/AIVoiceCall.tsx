import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react';
import { User } from '../types';

interface AIVoiceCallProps {
  user: User;
  onClose: () => void;
}

export const AIVoiceCall: React.FC<AIVoiceCallProps> = ({ user, onClose }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [status, setStatus] = useState('Connecting...');
  
  const audioContextInputRef = useRef<AudioContext | null>(null);
  const audioContextOutputRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sessionActiveRef = useRef(false);

  const decode = (base64: string) => {
    try {
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes;
    } catch (e) {
      console.error("Base64 decode error", e);
      return new Uint8Array(0);
    }
  };

  const encode = (bytes: Uint8Array) => {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  };

  useEffect(() => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      setStatus('API Key Missing');
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const startSession = async () => {
      try {
        audioContextInputRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        audioContextOutputRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        sessionPromiseRef.current = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-12-2025',
          callbacks: {
            onopen: () => {
              setStatus('Connected');
              sessionActiveRef.current = true;
              const ctx = audioContextInputRef.current!;
              const source = ctx.createMediaStreamSource(stream);
              const scriptProcessor = ctx.createScriptProcessor(4096, 1, 1);
              
              scriptProcessor.onaudioprocess = (e) => {
                if (isMuted || !sessionActiveRef.current) return;
                const inputData = e.inputBuffer.getChannelData(0);
                const int16 = new Int16Array(inputData.length);
                for (let i = 0; i < inputData.length; i++) {
                  int16[i] = inputData[i] * 32768;
                }
                const base64Data = encode(new Uint8Array(int16.buffer));
                sessionPromiseRef.current?.then(session => {
                  try {
                    session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' } });
                  } catch (e) {
                    console.warn("Failed to send audio input", e);
                  }
                }).catch(e => console.error("Session promise error during input", e));
              };
              
              source.connect(scriptProcessor);
              scriptProcessor.connect(ctx.destination);
            },
            onmessage: async (message) => {
              const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
              if (audioData) {
                setIsSpeaking(true);
                const ctx = audioContextOutputRef.current!;
                if (!ctx) return;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.onended = () => {
                  sourcesRef.current.delete(source);
                  if (sourcesRef.current.size === 0) setIsSpeaking(false);
                };
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
              }

              if (message.serverContent?.interrupted) {
                sourcesRef.current.forEach(s => {
                  try { s.stop(); } catch(e) {}
                });
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                setIsSpeaking(false);
              }
            },
            onclose: () => {
              setStatus('Call Ended');
              sessionActiveRef.current = false;
            },
            onerror: (e: any) => {
              console.error('Live API Error:', e);
              setStatus('Network Error');
              sessionActiveRef.current = false;
            }
          },
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
            systemInstruction: "You are the ChatFly AI buddy on a live voice call. Be energetic, concise, and helpful. Use a conversational tone."
          }
        });
      } catch (err: any) {
        console.error("Failed to start AI call:", err);
        setStatus(err.message?.includes("fetch") ? 'Network Error' : 'Permission Denied');
      }
    };

    startSession();

    return () => {
      sessionActiveRef.current = false;
      sessionPromiseRef.current?.then(s => {
        try { s.close(); } catch (e) {}
      }).catch(() => {});
      
      try {
        audioContextInputRef.current?.close();
        audioContextOutputRef.current?.close();
      } catch (e) {}
    };
  }, []);

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-between p-8 bg-zinc-950 text-white overflow-hidden"
      >
        <div className="absolute inset-0 z-0">
          <div className={`absolute inset-0 bg-primary/15 transition-opacity duration-1000 ${isSpeaking ? 'opacity-40' : 'opacity-10'}`}></div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-zinc-950/60 to-zinc-950"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[130px] animate-pulse"></div>
        </div>

        <div className="z-10 text-center mt-16">
          <span className="text-[10px] font-black text-primary uppercase tracking-[0.25em] bg-primary/10 border border-primary/20 px-3.5 py-1.5 rounded-full">
            AI Assistant Call
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-white mt-5">ChatFly AI</h1>
          <p className="text-primary font-bold uppercase tracking-widest text-xs mt-2">{status}</p>
        </div>

        <div className="z-10 relative my-auto">
          {/* Pulsing ring frequency */}
          <motion.div 
            animate={{ scale: [1, 2.1], opacity: [0.35, 0] }}
            transition={{ repeat: Infinity, duration: 2.5, ease: "easeOut" }}
            className="absolute rounded-full w-48 h-48 bg-primary/20 top-0 left-0"
          />
          <motion.div 
            animate={{ scale: [1, 1.7], opacity: [0.25, 0] }}
            transition={{ repeat: Infinity, duration: 2.5, delay: 0.8, ease: "easeOut" }}
            className="absolute rounded-full w-48 h-48 bg-primary/25 top-0 left-0"
          />
          
          <div className={`w-48 h-48 rounded-[2.5rem] flex items-center justify-center transition-all duration-500 border-4 relative z-10 overflow-hidden ${isSpeaking ? 'border-primary scale-105 shadow-[0_20px_50px_rgba(10,132,255,0.4)]' : 'border-white/10 bg-zinc-900 shadow-xl'}`}>
            <img src={user.avatar} className="w-full h-full object-cover grayscale-[0.3]" />
            
            {isSpeaking && (
              <div className="absolute inset-x-0 bottom-4 flex items-end justify-center gap-1.5 px-6 z-20 h-10">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <motion.div 
                    key={i} 
                    animate={{ height: ['15%', '85%', '15%'] }}
                    transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.1, ease: 'easeInOut' }}
                    className="w-1.5 bg-primary rounded-full" 
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="z-10 flex items-center justify-center gap-6 mb-12"
        >
          <motion.button 
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsMuted(!isMuted)}
            className={`w-16 h-16 rounded-2xl flex items-center justify-center backdrop-blur-2xl transition-all shadow-xl border cursor-pointer ${isMuted ? 'bg-red-500/80 border-red-500/30' : 'bg-white/10 hover:bg-white/20 border-white/10'}`}
          >
            {isMuted ? <MicOff className="w-6 h-6 stroke-[2.2]" /> : <Mic className="w-6 h-6 stroke-[2.2]" />}
          </motion.button>
          
          <motion.button 
            whileHover={{ scale: 1.15, rotate: -15 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="w-20 h-20 rounded-[2rem] bg-red-600 flex items-center justify-center shadow-2xl shadow-red-600/40 border border-red-500/10 cursor-pointer"
          >
            <PhoneOff className="w-7 h-7 text-white stroke-[2.2]" />
          </motion.button>

          <motion.button 
            whileHover={{ scale: 1.12 }}
            whileTap={{ scale: 0.9 }}
            className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-2xl hover:bg-white/20 border border-white/10 cursor-pointer"
          >
            <Volume2 className="w-6 h-6 stroke-[2.2]" />
          </motion.button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
