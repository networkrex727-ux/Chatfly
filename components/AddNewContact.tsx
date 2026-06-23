import React, { useState } from 'react';
import { 
  UserPlus, 
  Search, 
  X, 
  Loader2, 
  UserCheck, 
  AlertCircle,
  Mail
} from 'lucide-react';
import { auth } from '../firebase.ts';

interface AddNewContactModalProps {
  onClose: () => void;
  onAdd: (name: string, id: string, avatar?: string, email?: string) => void;
}

export const AddNewContactModal: React.FC<AddNewContactModalProps> = ({ onClose, onAdd }) => {
  const [email, setEmail] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundUser, setFoundUser] = useState<any | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setSearching(true);
    setSearchError(null);
    setFoundUser(null);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setSearchError("You must be logged in.");
        setSearching(false);
        return;
      }

      if (email.trim().toLowerCase() === currentUser.email?.toLowerCase()) {
        setSearchError("You cannot add yourself as a contact.");
        setSearching(false);
        return;
      }

      const idToken = await currentUser.getIdToken();
      const response = await fetch(`/api/users/by-email/${encodeURIComponent(email.trim().toLowerCase())}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          setSearchError("No registered ChatFly user found with this email.");
        } else {
          setSearchError("Search query failed. Please try again.");
        }
        setSearching(false);
        return;
      }

      const data = await response.json();
      setFoundUser(data);
    } catch (err) {
      console.error("Error searching contact:", err);
      setSearchError("Network request failed. Try again.");
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = () => {
    if (foundUser) {
      onAdd(
        foundUser.name || foundUser.email.split('@')[0], 
        foundUser.uid, 
        foundUser.avatar, 
        foundUser.email
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-zinc-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-gray-100 dark:border-zinc-850 shadow-2xl w-full max-w-md p-6 relative overflow-hidden">
        {/* Decorative background accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary to-blue-500"></div>

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-xl text-primary">
              <UserPlus className="w-5 h-5 stroke-[2.2]" />
            </div>
            <h2 className="text-lg font-black text-gray-900 dark:text-white tracking-tight">Add New Contact</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search form */}
        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-widest mb-2 ml-1">
              Enter User's Registered Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
              <input
                type="email"
                id="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-24 py-3 bg-gray-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800/80 rounded-xl font-bold text-xs text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="friend@example.com"
              />
              <button
                type="submit"
                disabled={searching || !email.trim()}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-primary text-white hover:bg-blue-600 font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-lg disabled:opacity-50 transition flex items-center gap-1.5 cursor-pointer"
              >
                {searching ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Search className="w-3 h-3 stroke-[2.5]" />
                )}
                Search
              </button>
            </div>
          </div>
        </form>

        {/* Results indicator */}
        <div className="mt-6">
          {searchError && (
            <div className="p-4 bg-red-500/5 border border-red-500/10 rounded-2xl flex items-start gap-2.5 text-xs text-red-500 dark:text-red-400 animate-fadeIn">
              <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-bold">{searchError}</p>
            </div>
          )}

          {foundUser && (
            <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl flex items-center justify-between animate-fadeIn">
              <div className="flex items-center min-w-0 mr-2">
                <img 
                  src={foundUser.avatar || `https://picsum.photos/seed/${foundUser.uid}/200/200`} 
                  alt={foundUser.name} 
                  className="w-12 h-12 rounded-xl object-cover shrink-0 mr-3 border border-gray-100 dark:border-zinc-805"
                />
                <div className="min-w-0">
                  <h3 className="font-extrabold text-sm text-gray-900 dark:text-white truncate">{foundUser.name || 'ChatFly User'}</h3>
                  <p className="text-[10px] text-gray-400 dark:text-zinc-500 font-semibold truncate uppercase mt-0.5">{foundUser.email}</p>
                </div>
              </div>

              <button
                onClick={handleAdd}
                className="bg-emerald-500 text-white hover:bg-emerald-600 font-bold text-[10px] uppercase tracking-wider px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-lg shadow-emerald-500/10"
              >
                <UserCheck className="w-3.5 h-3.5 stroke-[2.5]" />
                Add Contact
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100 dark:border-zinc-800/50 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 font-bold text-xs uppercase tracking-wider text-gray-500 dark:text-zinc-400 bg-gray-50 dark:bg-zinc-800 rounded-xl hover:bg-gray-150 dark:hover:bg-zinc-750 transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
