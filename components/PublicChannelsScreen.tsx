
import React from 'react';
import { ThreeDotsVerticalIcon, CommunityIcon, PlusIcon } from './icons';

interface CommunitiesScreenProps {
    onCreateNew?: () => void;
}

export const CommunitiesScreen: React.FC<CommunitiesScreenProps> = ({ onCreateNew }) => {
    return (
        <div className="w-full h-full bg-white dark:bg-zinc-900 flex flex-col font-sans">
            <header className="flex-shrink-0 flex items-center justify-between p-4 bg-white dark:bg-zinc-800">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Communities</h1>
                <button className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-700" aria-label="More options">
                    <ThreeDotsVerticalIcon className="w-5 h-5" />
                </button>
            </header>

            <main className="flex-grow flex flex-col items-center justify-center p-8 text-center">
                <div className="w-32 h-32 bg-gray-50 dark:bg-zinc-800/50 rounded-[2.5rem] flex items-center justify-center mb-8 rotate-3">
                    <CommunityIcon className="w-16 h-16 text-gray-200 dark:text-zinc-700" />
                </div>
                
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Stay connected with a community</h2>
                <p className="text-gray-500 dark:text-gray-400 max-w-sm mb-8 leading-relaxed">
                    Communities bring members together in topic-based groups, and make it easy to get admin announcements.
                </p>

                <button 
                    onClick={onCreateNew}
                    className="w-full max-w-xs bg-primary text-white font-bold py-4 rounded-2xl shadow-xl shadow-primary/20 hover:bg-blue-600 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                    <PlusIcon className="w-5 h-5" />
                    New Community
                </button>

                <div className="mt-12 p-6 bg-gray-50 dark:bg-zinc-800/30 rounded-3xl border border-gray-100 dark:border-zinc-800 w-full max-w-md">
                    <div className="flex items-center text-left">
                        <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center mr-4">
                            <PlusIcon className="w-6 h-6 text-secondary" />
                        </div>
                        <div>
                            <p className="font-bold text-gray-900 dark:text-white">Already have one?</p>
                            <p className="text-sm text-gray-500">Ask the admin to invite you to join.</p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};
