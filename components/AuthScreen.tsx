import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile 
} from 'firebase/auth';
import { 
  auth, 
  googleProvider, 
  facebookProvider, 
  appleProvider, 
  signInWithPopup 
} from '../firebase.ts';
import { AppLogo } from './icons.tsx';
import { Mail, Lock, User, AlertCircle, Sparkles } from 'lucide-react';

interface AuthScreenProps {
  onLogin: (user: any) => void;
}

type AuthMode = 'login' | 'register';

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncUserWithCloudSQL = async (firebaseUser: any, customDisplayName?: string) => {
    try {
      const idToken = await firebaseUser.getIdToken();
      const response = await fetch('/api/users/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: customDisplayName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          avatar: firebaseUser.photoURL || `https://picsum.photos/seed/${firebaseUser.uid}/200/200`,
          status: 'Hey there! I am using ChatFly ✨'
        })
      });

      if (!response.ok) {
        throw new Error('Could not synchronize user profile with Cloud SQL backend.');
      }
      return await response.json();
    } catch (err: any) {
      console.error('Cloud SQL sync error:', err);
      // We still proceed so the app is usable, but log the error
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === 'register') {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        const user = credential.user;
        
        await updateProfile(user, {
          displayName: username || email.split('@')[0]
        });

        // Sync with Cloud SQL Postgres
        await syncUserWithCloudSQL(user, username);
        onLogin(user);
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        const user = credential.user;
        
        // Sync with Cloud SQL Postgres
        await syncUserWithCloudSQL(user);
        onLogin(user);
      }
    } catch (err: any) {
      console.error('Firebase Email Auth Error:', err);
      let errMsg = 'Authentication failed. Please check your inputs.';
      if (err.code === 'auth/email-already-in-use') {
        errMsg = 'This email is already registered.';
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        errMsg = 'Invalid email or password.';
      } else if (err.code === 'auth/weak-password') {
        errMsg = 'Password is too weak (min 6 characters).';
      } else {
        errMsg = err.message || errMsg;
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialAuth = async (provider: any) => {
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Sync with Cloud SQL Postgres
      await syncUserWithCloudSQL(user);
      onLogin(user);
    } catch (err: any) {
      console.error('Social auth error:', err);
      if (err.code !== 'auth/popup-closed-by-user') {
        setError(err.message || 'Social authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-white dark:bg-zinc-950 p-6 font-sans overflow-y-auto relative select-none">
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-sky-500/10 rounded-full blur-[130px] pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[130px] pointer-events-none animate-pulse delay-700"></div>

      <div className="mb-6 flex flex-col items-center gap-2">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="p-1 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 dark:border-zinc-800"
        >
          <AppLogo className="w-12 h-12 rounded-2xl"/>
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-black text-gray-900 dark:text-white tracking-tight"
        >
          ChatFly
        </motion.h1>
      </div>
      
      <motion.div 
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 350, damping: 28 }}
        className="w-full max-w-sm p-6 bg-white/70 dark:bg-zinc-900/40 backdrop-blur-3xl rounded-[2rem] shadow-2xl border border-gray-100/50 dark:border-zinc-800/80"
      >
        <div className="text-center mb-5">
          <motion.h2 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-sky-500" />
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </motion.h2>
          <p className="text-xs text-sky-600 dark:text-sky-400 mt-1 font-medium">Real-Time Cloud Connected Engine</p>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs rounded-xl flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-3">
          <AnimatePresence mode="popLayout">
            {mode === 'register' && (
              <motion.div
                key="register-field"
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -10 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="relative"
              >
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-650">
                  <User className="w-4 h-4" />
                </span>
                <input 
                  placeholder="Full Name" 
                  type="text" 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)} 
                  required 
                  className="w-full pl-11 pr-4 py-3 bg-white/45 dark:bg-zinc-900/60 backdrop-blur-md border border-gray-100 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none transition-all text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-zinc-600 font-medium"
                />
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-650">
              <Mail className="w-4 h-4" />
            </span>
            <input 
              placeholder="Email" 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              className="w-full pl-11 pr-4 py-3 bg-white/45 dark:bg-zinc-900/60 backdrop-blur-md border border-gray-100 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none transition-all text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-zinc-600 font-medium"
            />
          </div>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-650">
              <Lock className="w-4 h-4" />
            </span>
            <input 
              placeholder="Password" 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              className="w-full pl-11 pr-4 py-3 bg-white/45 dark:bg-zinc-900/60 backdrop-blur-md border border-gray-100 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none transition-all text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-zinc-600 font-medium"
            />
          </div>
          
          <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} className="w-full pt-1">
            <button
              disabled={loading}
              type="submit"
              className="w-full py-3.5 font-bold text-white bg-gradient-to-r from-sky-500 to-indigo-600 rounded-xl shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30 transition-all disabled:opacity-50 flex items-center justify-center border border-white/10 cursor-pointer"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white/30 border-t-white"></div>
              ) : (
                mode === 'login' ? 'Sign In' : 'Sign Up'
              )}
            </button>
          </motion.div>
        </form>

        {/* Separator / Social Login */}
        <div className="flex items-center my-4">
          <div className="flex-1 border-t border-zinc-200 dark:border-zinc-800/80"></div>
          <span className="px-3 text-[10px] text-zinc-400 uppercase tracking-widest font-bold">Or Connect with</span>
          <div className="flex-1 border-t border-zinc-200 dark:border-zinc-800/80"></div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {/* Google */}
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleSocialAuth(googleProvider)}
            disabled={loading}
            className="flex items-center justify-center p-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800/60 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.648 2.455-2.5 4.314-5.115 4.904v3.08h7.915c4.618-4.254 7.273-10.518 7.273-16.711a14.73 14.73 0 0 0-.256-2.531l-16.704-.43v4.618Z" transform="translate(-10.24 -2) scale(.5)" />
              <path fill="#4285F4" d="M22.48 12.285c0-.79-.071-1.55-.2-2.285H12v4.325h5.88c-.255 1.345-1.01 2.485-2.15 3.245l3.295 2.555c1.925-1.775 3.455-4.815 3.455-8.105V9.45H12v2.835h10.48Z" transform="translate(-10.24 -2) scale(.5)" />
              <path fill="#FBBC05" d="M12 22.48c3.24 0 5.97-1.075 7.96-2.915l-3.295-2.555c-.915.615-2.085.985-3.47.985-2.67 0-4.935-1.805-5.74-4.23H2.04v2.605C4.025 20.315 7.74 22.48 12 22.48Z" transform="translate(-10.24 -2) scale(.5)" />
              <path fill="#34A853" d="M12 3.195c1.765 0 3.35.61 4.595 1.795l3.435-3.41C17.96.84 15.24 0 12 0 7.74 0 4.025 2.165 2.04 5.375l5.74 2.6c.805-2.425 3.07-4.23 5.74-4.23v-1.12Z" transform="translate(-10.24 -2) scale(.5)" />
            </svg>
          </motion.button>

          {/* Facebook */}
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleSocialAuth(facebookProvider)}
            disabled={loading}
            className="flex items-center justify-center p-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800/60 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5 text-indigo-600 fill-current" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
          </motion.button>

          {/* Apple */}
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleSocialAuth(appleProvider)}
            disabled={loading}
            className="flex items-center justify-center p-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800/60 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5 text-gray-900 dark:text-white fill-current" viewBox="0 0 24 24">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.04 2.48-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.17.67-2.88 1.48-.63.73-1.18 1.87-1.03 2.97 1.12.09 2.23-.58 2.92-1.39z"/>
            </svg>
          </motion.button>
        </div>

        <button 
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError(null);
          }}
          className="w-full mt-5 text-xs font-bold text-sky-600 dark:text-sky-450 hover:text-indigo-650 transition-all hover:underline underline-offset-4 cursor-pointer"
        >
          {mode === 'login' ? "New here? Create account" : "Already have an account? Login"}
        </button>
      </motion.div>
      
      <p className="mt-8 text-[9px] text-zinc-400 dark:text-zinc-650 uppercase tracking-[0.25em] font-black opacity-80">
        CLOUD-SQL SECURE SYNCED
      </p>
    </div>
  );
};
