import React, { useState } from 'react';
import { User } from '../types';
import { ArrowLeftIcon, CameraIcon, CheckIcon, UserIcon } from './icons';

interface NewGroupScreenProps {
  contacts: User[];
  onCreate: (groupName: string, members: string[]) => void;
  onBack: () => void;
}

export const NewGroupScreen: React.FC<NewGroupScreenProps> = ({ contacts, onCreate, onBack }) => {
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  
  const toggleMember = (id: string) => {
    setSelectedMembers(prev => 
      prev.includes(id) ? prev.filter(memberId => memberId !== id) : [...prev, id]
    );
  };

  const handleCreate = () => {
    if (groupName.trim() && selectedMembers.length > 0) {
      onCreate(groupName, selectedMembers);
    } else {
      alert('Please provide a group name and select at least one member.');
    }
  };

  return (
    <div className="w-full h-full bg-white dark:bg-zinc-900 flex flex-col font-sans">
      <header className="flex-shrink-0 flex items-center p-4 bg-white dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700">
        <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700" aria-label="Back">
          <ArrowLeftIcon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
        </button>
        <h1 className="text-xl font-semibold ml-4 text-gray-900 dark:text-white">New Group</h1>
      </header>

      <main className="flex-grow overflow-y-auto p-4">
        <div className="flex items-center space-x-4 mb-6">
          <button className="w-16 h-16 rounded-full bg-gray-200 dark:bg-zinc-700 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-zinc-600">
            <CameraIcon className="w-8 h-8"/>
          </button>
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Group Name"
            className="flex-grow bg-transparent text-gray-800 dark:text-gray-200 text-lg border-b-2 border-primary focus:outline-none"
          />
        </div>

        <h2 className="text-sm font-semibold text-primary dark:text-secondary mb-2">Select Members</h2>
        <ul className="space-y-1">
          {contacts.map(contact => (
            <li 
              key={contact.id} 
              onClick={() => toggleMember(contact.id)}
              className="flex items-center p-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg"
            >
              <div className="relative">
                <img src={contact.avatar} alt={contact.name} className="w-12 h-12 rounded-full object-cover" />
                {selectedMembers.includes(contact.id) && (
                  <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                    <CheckIcon className="w-6 h-6 text-white"/>
                  </div>
                )}
              </div>
              <div className="flex-grow ml-4">
                <h3 className="font-medium text-gray-800 dark:text-gray-200">{contact.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{contact.status}</p>
              </div>
            </li>
          ))}
        </ul>
      </main>
      
      <footer className="p-4">
          <button 
            onClick={handleCreate}
            className="w-full bg-primary text-white rounded-lg py-3 font-semibold hover:bg-blue-600 transition disabled:bg-gray-300 dark:disabled:bg-zinc-700"
            disabled={!groupName.trim() || selectedMembers.length === 0}
            >
                Create Group
          </button>
      </footer>
    </div>
  );
};
