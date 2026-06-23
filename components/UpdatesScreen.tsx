import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MoreVertical, Camera, Pencil, Plus, Tv } from 'lucide-react';
import { auth } from '../firebase.ts';

interface UpdatesScreenProps {
    onOpenStatus: (statusData: any) => void;
    onOpenChannel: (name: string, avatar: string) => void;
    currentUser: any;
}

export const UpdatesScreen: React.FC<UpdatesScreenProps> = ({ onOpenStatus, onOpenChannel, currentUser }) => {
    const [myStatuses, setMyStatuses] = useState<string[]>([]);
    const [allStatuses, setAllStatuses] = useState<any[]>([]);
    const fileRef = useRef<HTMLInputElement>(null);



    const fetchStatusesFromCloudSQL = async () => {
        const firebaseUser = auth.currentUser;
        if (!firebaseUser) return;
        try {
            const idToken = await firebaseUser.getIdToken();
            const res = await fetch('/api/statuses', {
                headers: {
                    'Authorization': `Bearer ${idToken}`
                }
            });
            if (res.ok) {
                const data = await res.json();
                setAllStatuses(data);
                
                // Set own status if present
                const ownList = data
                    .filter((s: any) => s.userUid === firebaseUser.uid)
                    .map((s: any) => s.mediaUrl);
                if (ownList.length > 0) {
                    setMyStatuses(ownList);
                }
            }
        } catch (err) {
            console.error("Failed to load statuses from Cloud SQL:", err);
        }
    };

    useEffect(() => {
        fetchStatusesFromCloudSQL();
    }, []);

    const handleAddStatus = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async (ev) => {
                const mediaUrl = ev.target?.result as string;
                setMyStatuses(prev => [mediaUrl, ...prev]);

                // Sync status upload with Cloud SQL Postgres
                const firebaseUser = auth.currentUser;
                if (firebaseUser) {
                    try {
                        const idToken = await firebaseUser.getIdToken();
                        const res = await fetch('/api/statuses', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${idToken}`
                            },
                            body: JSON.stringify({
                                mediaUrl: mediaUrl,
                                timeText: 'Just now'
                            })
                        });
                        
                        if (res.ok) {
                            fetchStatusesFromCloudSQL();
                        }
                    } catch (err) {
                        console.error("Failed to push status to PostgreSQL:", err);
                    }
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleViewOwnStatus = () => {
        if (myStatuses.length > 0) {
            onOpenStatus({
                id: 999,
                name: "My Status",
                avatar: currentUser?.avatar,
                media: myStatuses,
                time: "Just now",
                isOwn: true,
                views: 12
            });
        } else {
            fileRef.current?.click();
        }
    };

    const renderedUpdates = allStatuses.map(status => ({
        id: status.id,
        name: status.userName || 'User',
        avatar: status.userAvatar || 'https://picsum.photos/seed/default/200/200',
        media: [status.mediaUrl],
        time: status.timeText || 'Just now'
    }));

    return (
        <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full h-full bg-white dark:bg-zinc-950 flex flex-col relative font-sans overflow-hidden"
        >
            <header className="flex-shrink-0 flex items-center justify-between p-5 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border-b border-gray-105 dark:border-zinc-900/80 sticky top-0 z-10 text-sm">
                <div>
                    <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Updates</h1>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="flex h-1.5 w-1.5 rounded-full bg-secondary"></span>
                      <p className="text-[9px] text-gray-400 dark:text-zinc-500 font-bold uppercase tracking-[0.2em]">Latest Feeds</p>
                    </div>
                </div>
                <div className="flex items-center space-x-2">
                    <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2.5 rounded-xl text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                        <Search className="w-5 h-5 stroke-[2.2]" />
                    </motion.button>
                    <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2.5 rounded-xl text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                        <MoreVertical className="w-5 h-5 stroke-[2.2]" />
                    </motion.button>
                </div>
            </header>

            <main className="flex-grow overflow-y-auto px-4 pt-5 pb-24 scrollbar-hide text-sm">
                <section className="mb-8">
                    <h2 className="text-md font-extrabold text-gray-900 dark:text-gray-100 mb-4 px-1.5 tracking-tight">Stories / Statuses</h2>
                    <div className="flex space-x-4 overflow-x-auto py-2 -mx-4 px-4 scrollbar-hide">
                        <div className="flex flex-col items-center space-y-2.5 w-20 flex-shrink-0 group">
                            <motion.button 
                                whileTap={{ scale: 0.93 }}
                                onClick={handleViewOwnStatus} 
                                className="relative cursor-pointer"
                            >
                                <div className={`w-16 h-16 rounded-[1.5rem] p-0.5 border-2 transition-all duration-300 ${myStatuses.length > 0 ? 'border-primary scale-105 shadow-lg shadow-primary/20' : 'border-dashed border-gray-300 dark:border-zinc-850'}`}>
                                    {myStatuses.length > 0 ? (
                                        <div className="w-full h-full rounded-[1.25rem] overflow-hidden">
                                            {myStatuses[0].startsWith('data:video') ? (
                                                <video src={myStatuses[0]} className="w-full h-full object-cover" />
                                            ) : (
                                                <img src={myStatuses[0]} className="w-full h-full object-cover" />
                                            )}
                                        </div>
                                    ) : (
                                        <div className="w-full h-full rounded-[1.25rem] bg-gray-50 dark:bg-zinc-900 flex items-center justify-center">
                                            <Plus className="w-5 h-5 text-gray-400 stroke-[2.2]"/>
                                        </div>
                                    )}
                                </div>
                                {myStatuses.length === 0 && (
                                    <span className="absolute bottom-0 right-0 block h-6 w-6 bg-primary rounded-xl border-2 border-white dark:border-zinc-950 flex items-center justify-center shadow-lg">
                                        <Plus className="w-3.5 h-3.5 text-white stroke-[2.5]"/>
                                    </span>
                                )}
                            </motion.button>
                            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest text-center">My Status</p>
                        </div>
                        
                        {renderedUpdates.map(update => (
                            <div key={update.id} className="flex flex-col items-center space-y-2.5 w-20 flex-shrink-0 group">
                                <motion.button 
                                    whileTap={{ scale: 0.93 }}
                                    onClick={() => onOpenStatus(update)} 
                                    className="relative cursor-pointer"
                                >
                                    <div className="w-16 h-16 rounded-[1.5rem] p-0.5 border-2 border-secondary shadow-lg shadow-secondary/15">
                                        <img src={update.avatar} className="w-full h-full rounded-[1.25rem] object-cover" />
                                    </div>
                                    <span className="absolute bottom-0 right-0 block h-3 w-3 bg-secondary rounded-full border-2 border-white dark:border-zinc-950"></span>
                                </motion.button>
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest text-center truncate w-full px-1">{update.name.split(' ')[0]}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mt-8">
                    <div className="flex justify-between items-center mb-5 px-1.5">
                        <h2 className="text-md font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">Channels</h2>
                        <button className="text-[10px] font-black text-primary tracking-widest uppercase cursor-pointer">Explore</button>
                    </div>
                    
                    <motion.div 
                        initial={{ scale: 0.98, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="flex flex-col items-center justify-center py-12 px-6 text-center border border-gray-100/50 dark:border-zinc-900 rounded-[2rem] bg-gray-50/40 dark:bg-zinc-900/30"
                    >
                        <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                            <Tv className="w-7 h-7 text-primary/80 stroke-[2.2]" />
                        </div>
                        <h3 className="text-gray-900 dark:text-white font-bold text-sm tracking-tight mb-1">Follow Public Channels</h3>
                        <p className="text-xs text-gray-500 dark:text-zinc-400 max-w-[240px] mx-auto leading-relaxed">Stay updated on technology, sports, coding, and news directly inside ChatFly.</p>
                        <motion.button 
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.96 }}
                            className="mt-6 px-8 py-3 bg-primary text-white text-[10px] font-black tracking-widest uppercase rounded-2xl shadow-xl shadow-primary/25 cursor-pointer"
                        >
                            Find Channels
                        </motion.button>
                    </motion.div>
                </section>
            </main>

            {/* Quick Create Buttons on Side */}
            <div className="absolute bottom-24 right-6 flex flex-col items-center space-y-3.5 z-30">
                 <motion.button 
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    className="bg-white/90 dark:bg-zinc-90 w-12 h-12 flex items-center justify-center dark:bg-zinc-900/90 backdrop-blur-xl text-gray-700 dark:text-gray-300 rounded-xl shadow-lg border border-gray-100 dark:border-zinc-800 cursor-pointer"
                 >
                    <Pencil className="w-5 h-5 stroke-[2.2]" />
                  </motion.button>
                  <motion.button 
                    whileHover={{ scale: 1.15, y: -2 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => fileRef.current?.click()} 
                    className="bg-primary text-white w-14 h-14 flex items-center justify-center rounded-2xl shadow-[0_10px_30px_rgba(10,132,255,0.45)] border border-white/25 cursor-pointer"
                  >
                    <Camera className="w-5.5 h-5.5 stroke-[2.2]" />
                  </motion.button>
             </div>
             <input type="file" ref={fileRef} className="hidden" accept="image/*,video/*" onChange={handleAddStatus} />
         </motion.div>
     );
 };
