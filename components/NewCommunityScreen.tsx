import React, { useState } from 'react';
import { ArrowLeftIcon, CameraIcon, CommunityIcon } from './icons';

interface NewCommunityScreenProps {
  onCreate: (communityName: string, description: string) => void;
  onBack: () => void;
}

export const NewCommunityScreen: React.FC<NewCommunityScreenProps> = ({ onCreate, onBack }) => {
  const [communityName, setCommunityName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = () => {
    if (communityName.trim()) {
      onCreate(communityName, description);
    } else {
      alert('Please provide a community name.');
    }
  };

  return (
    <div className="w-full h-full bg-white dark:bg-zinc-900 flex flex-col font-sans">
      <header className="flex-shrink-0 flex items-center p-4 bg-white dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700">
        <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700" aria-label="Back">
          <ArrowLeftIcon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
        </button>
        <h1 className="text-xl font-semibold ml-4 text-gray-900 dark:text-white">New Community</h1>
      </header>
      
      <main className="flex-grow overflow-y-auto p-6 flex flex-col items-center">
        <div className="relative mb-8">
            <div className="w-32 h-32 rounded-lg bg-gray-200 dark:bg-zinc-700 flex items-center justify-center">
                <CommunityIcon className="w-16 h-16 text-gray-500 dark:text-gray-400" />
            </div>
          <button
            className="absolute bottom-1 right-1 bg-primary text-white w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-blue-600 transition"
            aria-label="Change community picture"
          >
            <CameraIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="w-full max-w-sm space-y-6">
          <div>
            <label htmlFor="community-name" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1 ml-1">
              Community Name
            </label>
            <input
              type="text"
              id="community-name"
              value={communityName}
              onChange={(e) => setCommunityName(e.target.value)}
              className="w-full px-4 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none transition text-gray-800 dark:text-gray-200"
              placeholder="e.g. Hiking Club"
            />
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1 ml-1">
              Description (Optional)
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none transition text-gray-800 dark:text-gray-200 resize-none"
              placeholder="Describe your community"
            />
          </div>
        </div>
      </main>

      <footer className="p-4">
        <button 
          onClick={handleCreate}
          className="w-full bg-primary text-white rounded-lg py-3 font-semibold hover:bg-blue-600 transition disabled:bg-gray-300 dark:disabled:bg-zinc-700"
          disabled={!communityName.trim()}
        >
            Create Community
        </button>
      </footer>
    </div>
  );
};
