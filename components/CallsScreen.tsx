import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Video, Search, MoreVertical, PhoneCall, ArrowUpRight, ArrowDownLeft, Loader2, Calendar } from 'lucide-react';
import { auth, db } from '../firebase.ts';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

interface CallRecord {
    id: string;
    callerUid: string;
    callerName: string;
    receiverUid: string;
    receiverName: string;
    receiverAvatar: string;
    type: 'voice' | 'video';
    timestamp: string;
}

export const CallsScreen: React.FC = () => {
    const [calls, setCalls] = useState<CallRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const currentUser = auth.currentUser;
        if (!currentUser) return;

        // Query historical and realtime calls logs
        const q = query(collection(db, 'calls'), orderBy('timestamp', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const records: CallRecord[] = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                // Filter client side so we do not generate a Firestore index error
                if (data.callerUid === currentUser.uid || data.receiverUid === currentUser.uid) {
                    records.push({
                        id: doc.id,
                        callerUid: data.callerUid,
                        callerName: data.callerName,
                        receiverUid: data.receiverUid,
                        receiverName: data.receiverName,
                        receiverAvatar: data.receiverAvatar || `https://picsum.photos/seed/${data.receiverUid}/200/200`,
                        type: data.type || 'voice',
                        timestamp: data.timestamp
                    });
                }
            });
            setCalls(records);
            setLoading(false);
        }, (err) => {
            console.error("Firestore calls fetching failed:", err);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const filteredCalls = calls.filter(call => {
        const currentUser = auth.currentUser;
        const targetName = call.callerUid === currentUser?.uid ? call.receiverName : call.callerName;
        return targetName.toLowerCase().includes(searchQuery.toLowerCase());
    });

    return (
        <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full h-full bg-white dark:bg-zinc-950 flex flex-col relative font-sans overflow-hidden"
        >
            {/* Header */}
            <header className="flex-shrink-0 flex items-center justify-between p-5 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border-b border-gray-100 dark:border-zinc-900/80 sticky top-0 z-10 text-sm">
                <div className="flex-grow">
                    <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">Calls Log</h1>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="flex h-1.5 w-1.5 rounded-full bg-secondary"></span>
                      <p className="text-[9px] text-gray-400 dark:text-zinc-500 font-bold uppercase tracking-[0.2em]">Real Time Connection History</p>
                    </div>
                </div>
                <div className="flex bg-gray-50 dark:bg-zinc-800/60 rounded-xl px-2.5 py-1.5 items-center mr-2 max-w-[160px] sm:max-w-[200px]">
                    <Search className="w-4 h-4 text-gray-400 mr-2" />
                    <input 
                        type="text" 
                        placeholder="Search logs..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-transparent border-0 outline-none text-xs text-gray-800 dark:text-white placeholder-gray-400 font-semibold w-full"
                    />
                </div>
            </header>

            {loading ? (
                <div className="flex-grow flex flex-col items-center justify-center p-8 text-center text-sm text-gray-500">
                    <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
                    <p className="font-bold uppercase tracking-widest text-[10px]">Calling records synching...</p>
                </div>
            ) : filteredCalls.length === 0 ? (
                <main className="flex-grow flex flex-col items-center justify-center px-8 text-center pb-20">
                    <div className="w-24 h-24 bg-gray-50 dark:bg-zinc-900 border border-gray-100/50 dark:border-zinc-800 rounded-[2.25rem] flex items-center justify-center mb-6 shadow-sm">
                        <Phone className="w-10 h-10 text-gray-300 dark:text-zinc-700 stroke-[1.5]" />
                    </div>
                    <h2 className="text-xl font-extrabold text-gray-900 dark:text-white mb-2 tracking-tight">No recent calls</h2>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 max-w-xs mx-auto leading-relaxed">
                        Start a crystal-clear call with any of your contacts on ChatFly inside active conversation screens.
                    </p>
                </main>
            ) : (
                <main className="flex-grow overflow-y-auto px-4 py-4 space-y-2 pb-24">
                    <AnimatePresence mode="popLayout">
                        {filteredCalls.map((call) => {
                            const isOutgoing = call.callerUid === auth.currentUser?.uid;
                            const peerName = isOutgoing ? call.receiverName : call.callerName;
                            const peerAvatar = isOutgoing ? call.receiverAvatar : `https://picsum.photos/seed/${call.callerUid}/200/200`;
                            const callDate = new Date(call.timestamp).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            });

                            return (
                                <motion.div 
                                    key={call.id}
                                    layout
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="p-3.5 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-850/70 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow"
                                >
                                    <div className="flex items-center min-w-0">
                                        <img src={peerAvatar} alt={peerName} className="w-11 h-11 rounded-xl object-cover shrink-0 mr-3 border border-gray-50" />
                                        <div className="min-w-0">
                                            <h3 className="font-bold text-gray-900 dark:text-white truncate text-sm">{peerName}</h3>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                {isOutgoing ? (
                                                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                ) : (
                                                    <ArrowDownLeft className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                                )}
                                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{isOutgoing ? 'Outgoing' : 'Incoming'}</span>
                                                <span className="text-gray-300 dark:text-zinc-700 font-medium">•</span>
                                                <span className="text-[10px] text-gray-400 font-semibold">{callDate}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <div className="p-2 bg-gray-50 dark:bg-zinc-800 rounded-xl text-gray-500 shrink-0">
                                            {call.type === 'video' ? (
                                                <Video className="w-4.5 h-4.5 text-primary stroke-[2.2]" />
                                            ) : (
                                                <Phone className="w-4.5 h-4.5 text-primary stroke-[2.2]" />
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </main>
            )}
        </motion.div>
    );
};
