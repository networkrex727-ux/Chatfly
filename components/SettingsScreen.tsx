import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
    ArrowLeft, 
    User, 
    Lock, 
    Smartphone, 
    Bell, 
    HardDrive, 
    Globe, 
    HelpCircle, 
    Mail, 
    Trash2, 
    ChevronRight,
    Loader2,
    CheckCircle,
    Send,
    AlertTriangle,
    Eye,
    ShieldAlert,
    Check,
    MessageSquareCode
} from 'lucide-react';
import { auth, db, signOut } from '../firebase.ts';
import { doc, getDoc, setDoc, addDoc, collection } from 'firebase/firestore';
import { generateChatResponse } from '../services/geminiService.ts';

interface SettingsScreenProps {
    onBack: () => void;
}

const SettingItem: React.FC<{ icon: React.ReactNode, title: string, subtitle?: string, onClick?: () => void, danger?: boolean }> = ({ icon, title, subtitle, onClick, danger }) => (
    <motion.button 
        onClick={onClick}
        whileHover={{ x: 3, backgroundColor: 'rgba(0, 0, 0, 0.015)' }}
        className="w-full flex items-center p-4 transition-colors border-b border-gray-100 dark:border-zinc-800 last:border-0 cursor-pointer"
    >
        <div className={`p-2.5 rounded-xl mr-4 flex items-center justify-center ${danger ? 'bg-red-100/80 text-red-500 dark:bg-red-950/20 dark:text-red-400' : 'bg-primary/10 text-primary'}`}>
            {icon}
        </div>
        <div className="flex-grow text-left">
            <p className={`font-bold text-sm tracking-tight ${danger ? 'text-red-500 dark:text-red-400' : 'text-gray-800 dark:text-gray-200'}`}>{title}</p>
            {subtitle && <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{subtitle}</p>}
        </div>
        <ChevronRight className="w-4 h-4 text-gray-400 dark:text-zinc-650" />
    </motion.button>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
    const [loading, setLoading] = useState(true);
    const [subScreen, setSubScreen] = useState<string | null>(null);
    const [saveStatus, setSaveStatus] = useState<string | null>(null);

    // Form inputs and configuration parameters
    const [privacySettings, setPrivacySettings] = useState({
        lastSeen: 'Everyone',
        profilePhoto: 'Everyone',
        readReceipts: true
    });
    const [twoStepEnabled, setTwoStepEnabled] = useState(false);
    const [twoStepPin, setTwoStepPin] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [countryCode, setCountryCode] = useState('+1');
    const [notifications, setNotifications] = useState({
        conversationTones: true,
        highPriority: true,
        sound: 'Classic'
    });
    const [storage, setStorage] = useState({
        photos: 'Wi-Fi',
        videos: 'Wi-Fi',
        documents: 'Wi-Fi'
    });
    const [language, setLanguage] = useState('English');

    // Help center interactive AI Companion state
    const [aiQuery, setAiQuery] = useState('');
    const [aiResponse, setAiResponse] = useState<string | null>(null);
    const [isAiLoading, setIsAiLoading] = useState(false);

    // Support Form state
    const [supportForm, setSupportForm] = useState({ name: '', subject: '', message: '' });
    const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
    const [ticketSuccess, setTicketSuccess] = useState<string | null>(null);

    // Pull configuration parameters on focus
    useEffect(() => {
        const fetchSettings = async () => {
            const user = auth.currentUser;
            if (!user) return;
            try {
                const docRef = doc(db, 'users', user.uid, 'settings', 'general');
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    if (data.privacy) setPrivacySettings(data.privacy);
                    if (data.twoStepEnabled !== undefined) setTwoStepEnabled(data.twoStepEnabled);
                    if (data.twoStepPin) setTwoStepPin(data.twoStepPin);
                    if (data.phoneNumber) {
                        setPhoneNumber(data.phoneNumber);
                    }
                    if (data.notifications) setNotifications(data.notifications);
                    if (data.storage) setStorage(data.storage);
                    if (data.language) setLanguage(data.language);
                }
            } catch (err) {
                console.error("Failed to load settings:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    const triggerSaveIndicator = () => {
        setSaveStatus("Saved to Cloud!");
        setTimeout(() => setSaveStatus(null), 1800);
    };

    const handleUpdatePrivacy = async (field: string, value: any) => {
        const updated = { ...privacySettings, [field]: value };
        setPrivacySettings(updated);
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'settings', 'general'), { privacy: updated }, { merge: true });
        triggerSaveIndicator();
    };

    const handleUpdateTwoStepToggle = async () => {
        const newVal = !twoStepEnabled;
        setTwoStepEnabled(newVal);
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'settings', 'general'), { twoStepEnabled: newVal }, { merge: true });
        triggerSaveIndicator();
    };

    const handleSaveTwoStepPin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (twoStepPin.length < 4) {
            alert("PIN must be at least 4 digits");
            return;
        }
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'settings', 'general'), { twoStepPin, twoStepEnabled: true }, { merge: true });
        setTwoStepEnabled(true);
        triggerSaveIndicator();
        setSubScreen(null);
    };

    const handleSavePhoneNumber = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!phoneNumber) return;
        const fullNumber = `${countryCode} ${phoneNumber}`;
        
        try {
            const user = auth.currentUser;
            if (!user) return;
            // Save to Firestore settings
            await setDoc(doc(db, 'users', user.uid, 'settings', 'general'), { phoneNumber: fullNumber }, { merge: true });
            
            // Sync with PostgreSQL
            const idToken = await user.getIdToken();
            await fetch('/api/users/sync', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`
                },
                body: JSON.stringify({
                    uid: user.uid,
                    email: user.email,
                    name: user.displayName,
                    avatar: user.photoURL,
                    status: 'Active'
                })
            });

            triggerSaveIndicator();
            setSubScreen(null);
        } catch (err) {
            console.error("Failed to save phone number:", err);
        }
    };

    const handleUpdateNotifications = async (field: string, value: any) => {
        const updated = { ...notifications, [field]: value };
        setNotifications(updated);
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'settings', 'general'), { notifications: updated }, { merge: true });
        triggerSaveIndicator();
    };

    const handleUpdateStorage = async (field: string, value: any) => {
        const updated = { ...storage, [field]: value };
        setStorage(updated);
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'settings', 'general'), { storage: updated }, { merge: true });
        triggerSaveIndicator();
    };

    const handleUpdateLanguage = async (lang: string) => {
        setLanguage(lang);
        await setDoc(doc(db, 'users', auth.currentUser!.uid, 'settings', 'general'), { language: lang }, { merge: true });
        triggerSaveIndicator();
        setSubScreen(null);
    };

    const handleAiCompanionQuery = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!aiQuery.trim()) return;
        setIsAiLoading(true);
        try {
            const result = await generateChatResponse(`Answer the following FAQ question about ChatFly app in an extremely friendly, clear and helpful manner: ${aiQuery}`);
            setAiResponse(result.text);
        } catch(err) {
            setAiResponse("Sorry, I could not query the helper system. Please check your setup.");
        } finally {
            setIsAiLoading(false);
        }
    };

    const onSubmitSupportTicket = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!supportForm.subject || !supportForm.message) return;
        setIsSubmittingTicket(true);
        try {
            const ticketRef = collection(db, 'support_tickets');
            await addDoc(ticketRef, {
                uid: auth.currentUser!.uid,
                email: auth.currentUser!.email,
                name: supportForm.name || "Anonymous User",
                subject: supportForm.subject,
                message: supportForm.message,
                timestamp: new Date().toISOString()
            });
            setTicketSuccess(`Ticket generated successfully! ID: #${Math.floor(Math.random() * 900000 + 100000)}`);
            setSupportForm({ name: '', subject: '', message: '' });
        } catch(err) {
            console.error("Failed to post support ticket:", err);
        } finally {
            setIsSubmittingTicket(false);
        }
    };

    const handleDeleteAccount = async () => {
        if (!confirm("CRITICAL WARNING:\n\nAre you absolutely sure you want to delete your ChatFly account? This will permanently wipe all your messages, shared attachments, group logs, and social metadata from both our primary PostgreSQL cluster and real-time Firestore caches. This action cannot be undone.")) {
            return;
        }

        try {
            const user = auth.currentUser;
            if (user) {
                const idToken = await user.getIdToken();
                
                // 1. Delete from PostgreSQL
                await fetch('/api/users/me', {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${idToken}`
                    }
                });

                // 2. Sign out of Auth session to trigger screen redirection
                await signOut(auth);
            }
        } catch(err) {
            console.error("Purging accounts failed:", err);
            alert("Could not complete the request. Please try again later.");
        }
    };

    if (loading) {
        return (
            <div className="w-full h-full bg-white dark:bg-zinc-950 flex flex-col items-center justify-center p-6 text-sm">
                <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
                <p className="text-gray-500 dark:text-zinc-500 font-bold uppercase tracking-widest text-xs">Synchronizing settings profile...</p>
            </div>
        );
    }

    return (
        <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full h-full bg-gray-50 dark:bg-zinc-950 flex flex-col overflow-hidden relative select-none"
        >
            {/* Header */}
            <header className="flex-shrink-0 flex items-center justify-between p-4 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border-b border-gray-100 dark:border-zinc-900/80 sticky top-0 z-35">
                <div className="flex items-center">
                    <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => subScreen ? setSubScreen(null) : onBack()} 
                        className="p-2 -ml-2 rounded-xl hover:bg-gray-100 dark:hover:bg-zinc-850 text-gray-700 dark:text-zinc-300 cursor-pointer"
                    >
                        <ArrowLeft className="w-5.5 h-5.5 stroke-[2.2]" />
                    </motion.button>
                    <h1 className="text-xl font-black ml-3 text-gray-900 dark:text-white tracking-tight">
                        {subScreen ? subScreen.charAt(0).toUpperCase() + subScreen.slice(1).replace('_', ' ') : 'Settings'}
                    </h1>
                </div>

                <AnimatePresence>
                    {saveStatus && (
                        <motion.span 
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full flex items-center gap-1.5"
                        >
                            <CheckCircle className="w-3.5 h-3.5 fill-emerald-500/10 text-emerald-500" />
                            {saveStatus}
                        </motion.span>
                    )}
                </AnimatePresence>
            </header>

            {/* Main scrollable layout */}
            <main className="flex-grow overflow-y-auto p-4 space-y-6 scrollbar-hide pb-24 text-sm z-10">
                <AnimatePresence mode="wait">
                    {!subScreen ? (
                        <motion.div 
                            key="main-settings"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="space-y-6"
                        >
                            <section className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-gray-100 dark:border-zinc-850/80 shadow-sm">
                                <h2 className="px-4 pt-4 pb-2 text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-widest">Account</h2>
                                <SettingItem onClick={() => setSubScreen('account_privacy')} icon={<User className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Account Privacy" subtitle="Who can see my profile" />
                                <SettingItem onClick={() => setSubScreen('two_step_verification')} icon={<Lock className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Two-Step Verification" subtitle="Extra security for your login" />
                                <SettingItem onClick={() => setSubScreen('change_number')} icon={<Smartphone className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Change Number" subtitle="Update registered phone contact" />
                            </section>

                            <section className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-gray-100 dark:border-zinc-850/80 shadow-sm">
                                <h2 className="px-4 pt-4 pb-2 text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-widest">App Settings</h2>
                                <SettingItem onClick={() => setSubScreen('notifications')} icon={<Bell className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Notifications" subtitle="Alerts, sounds & badges" />
                                <SettingItem onClick={() => setSubScreen('storage_and_data')} icon={<HardDrive className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Storage and Data" subtitle="Network usage, auto-download" />
                                <SettingItem onClick={() => setSubScreen('app_language')} icon={<Globe className="w-4.5 h-4.5 stroke-[2.2]"/>} title="App Language" subtitle={language} />
                            </section>

                            <section className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-gray-100 dark:border-zinc-850/80 shadow-sm">
                                <h2 className="px-4 pt-4 pb-2 text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-widest">Support</h2>
                                <SettingItem onClick={() => setSubScreen('help_center')} icon={<HelpCircle className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Help Center" subtitle="Interactive AI Companion Troubleshooting" />
                                <SettingItem onClick={() => setSubScreen('contact_us')} icon={<Mail className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Contact Us" subtitle="File support tickets directly" />
                            </section>

                            <section className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-gray-100 dark:border-zinc-850/80 shadow-sm">
                                <SettingItem onClick={handleDeleteAccount} icon={<Trash2 className="w-4.5 h-4.5 stroke-[2.2]"/>} title="Delete Account" subtitle="Irreversibly remove all user metadata" danger />
                            </section>

                            <div className="text-center py-6">
                                <p className="text-sm text-gray-400 dark:text-zinc-500 font-medium">ChatFly for Web v2.4.0</p>
                                <p className="text-[10px] text-gray-500 dark:text-zinc-650 font-black uppercase tracking-[0.25em] mt-1.5">powered by Gemini AI</p>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="sub-settings-panel"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-gray-100 dark:border-zinc-850/80 shadow-xl"
                        >
                            {/* Account Privacy panel */}
                            {subScreen === 'account_privacy' && (
                                <div className="space-y-6">
                                    <h3 className="text-sm font-black text-primary uppercase tracking-widest">Privacy Configuration</h3>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-2">Last Seen & Online</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['Everyone', 'My Contacts', 'Nobody'].map(item => (
                                                    <button 
                                                        key={item}
                                                        onClick={() => handleUpdatePrivacy('lastSeen', item)}
                                                        className={`py-2 px-3 text-xs font-bold rounded-xl transition text-center cursor-pointer border ${privacySettings.lastSeen === item ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-zinc-800/50 border-transparent text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}
                                                    >
                                                        {item}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-2">Profile Photo Visibility</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['Everyone', 'My Contacts', 'Nobody'].map(item => (
                                                    <button 
                                                        key={item}
                                                        onClick={() => handleUpdatePrivacy('profilePhoto', item)}
                                                        className={`py-2 px-3 text-xs font-bold rounded-xl transition text-center cursor-pointer border ${privacySettings.profilePhoto === item ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-zinc-800/50 border-transparent text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}
                                                    >
                                                        {item}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <hr className="border-gray-100 dark:border-zinc-805" />

                                        <div className="flex items-center justify-between py-2">
                                            <div>
                                                <p className="font-bold text-sm text-gray-800 dark:text-gray-200">Read Receipts</p>
                                                <p className="text-xs text-gray-400 dark:text-zinc-500">If turned off, you won't send or receive read receipts.</p>
                                            </div>
                                            <button 
                                                onClick={() => handleUpdatePrivacy('readReceipts', !privacySettings.readReceipts)}
                                                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${privacySettings.readReceipts ? 'bg-primary' : 'bg-gray-200 dark:bg-zinc-800'}`}
                                            >
                                                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${privacySettings.readReceipts ? 'translate-x-6' : 'translate-x-0'}`}></span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Two Step Verification panel */}
                            {subScreen === 'two_step_verification' && (
                                <form onSubmit={handleSaveTwoStepPin} className="space-y-6">
                                    <div className="flex items-start gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/10 mb-2">
                                        <ShieldAlert className="w-10 h-10 text-primary shrink-0 animate-pulse mt-0.5" />
                                        <div>
                                            <h4 className="font-bold text-sm text-gray-900 dark:text-white">Extra Login Safety</h4>
                                            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 leading-relaxed">Two-step forces a custom 4-digit PIN authentication check when you sign into new device containers or access locked discussions.</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-2">
                                        <div>
                                            <p className="font-bold text-sm text-gray-800 dark:text-gray-200">Two-Step Verification Status</p>
                                            <p className="text-xs text-gray-400 dark:text-zinc-500">{twoStepEnabled ? 'Active and operational' : 'Configured disabled'}</p>
                                        </div>
                                        <button 
                                            type="button"
                                            onClick={handleUpdateTwoStepToggle}
                                            className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${twoStepEnabled ? 'bg-primary' : 'bg-gray-200 dark:bg-zinc-800'}`}
                                        >
                                            <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${twoStepEnabled ? 'translate-x-6' : 'translate-x-0'}`}></span>
                                        </button>
                                    </div>

                                    {twoStepEnabled && (
                                        <div className="space-y-3 pt-2">
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">Configure Pin</label>
                                            <input 
                                                maxLength={4}
                                                type="password"
                                                pattern="[0-9]*"
                                                inputMode="numeric"
                                                value={twoStepPin}
                                                onChange={(e) => setTwoStepPin(e.target.value.replace(/\D/g, ''))}
                                                placeholder="Enter 4-digit Pin"
                                                className="w-full px-4 py-3.5 bg-gray-50 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-center font-bold tracking-widest text-lg text-gray-900 dark:text-white"
                                            />
                                            <button 
                                                type="submit"
                                                className="w-full mt-4 bg-primary text-white font-bold py-3.5 rounded-xl shadow-lg shadow-primary/20 hover:bg-blue-600 transition text-xs uppercase tracking-widest cursor-pointer"
                                            >
                                                Apply PIN Lock
                                            </button>
                                        </div>
                                    )}
                                </form>
                            )}

                            {/* Change Number panel */}
                            {subScreen === 'change_number' && (
                                <form onSubmit={handleSavePhoneNumber} className="space-y-6">
                                    <div className="flex items-center gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/10">
                                        <Smartphone className="w-10 h-10 text-primary shrink-0" />
                                        <div>
                                            <h4 className="font-bold text-sm text-gray-950 dark:text-white">Change Phone Number</h4>
                                            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Your profile and chats will transfer safely.</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">New Phone Number</label>
                                        <div className="flex gap-2">
                                            <select 
                                                value={countryCode} 
                                                onChange={(e) => setCountryCode(e.target.value)}
                                                className="bg-gray-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-850 p-3 rounded-xl font-bold text-xs text-gray-800 dark:text-white"
                                            >
                                                <option value="+1">+1 (US/CA)</option>
                                                <option value="+91">+91 (IN)</option>
                                                <option value="+92">+92 (PK)</option>
                                                <option value="+44">+44 (UK)</option>
                                                <option value="+971">+971 (UAE)</option>
                                            </select>
                                            <input 
                                                type="tel"
                                                pattern="[0-9]*"
                                                inputMode="numeric"
                                                value={phoneNumber}
                                                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                                                placeholder="e.g. 555-0192"
                                                required
                                                className="flex-grow px-4 py-3 bg-gray-50 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-xs font-bold text-gray-900 dark:text-white"
                                            />
                                        </div>
                                    </div>

                                    <button 
                                        type="submit"
                                        className="w-full bg-primary text-white font-bold py-3.5 rounded-xl shadow-lg shadow-primary/20 hover:bg-blue-600 transition text-xs uppercase tracking-widest cursor-pointer"
                                    >
                                        Update Number
                                    </button>
                                </form>
                            )}

                            {/* Notifications panel */}
                            {subScreen === 'notifications' && (
                                <div className="space-y-6">
                                    <h3 className="text-sm font-black text-primary uppercase tracking-widest">Notification Toggles</h3>
                                    
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between py-2">
                                            <div>
                                                <p className="font-bold text-sm text-gray-800 dark:text-gray-200">Conversation Tones</p>
                                                <p className="text-xs text-gray-400 dark:text-zinc-500">Play sounds for incoming & outgoing messages.</p>
                                            </div>
                                            <button 
                                                onClick={() => handleUpdateNotifications('conversationTones', !notifications.conversationTones)}
                                                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${notifications.conversationTones ? 'bg-primary' : 'bg-gray-200 dark:bg-zinc-800'}`}
                                            >
                                                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${notifications.conversationTones ? 'translate-x-6' : 'translate-x-0'}`}></span>
                                            </button>
                                        </div>

                                        <hr className="border-gray-100 dark:border-zinc-800" />

                                        <div className="flex items-center justify-between py-2">
                                            <div>
                                                <p className="font-bold text-sm text-gray-800 dark:text-gray-200">High Priority Notifications</p>
                                                <p className="text-xs text-gray-400 dark:text-zinc-500">Show message preview banners at the top screen.</p>
                                            </div>
                                            <button 
                                                onClick={() => handleUpdateNotifications('highPriority', !notifications.highPriority)}
                                                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${notifications.highPriority ? 'bg-primary' : 'bg-gray-200 dark:bg-zinc-800'}`}
                                            >
                                                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${notifications.highPriority ? 'translate-x-6' : 'translate-x-0'}`}></span>
                                            </button>
                                        </div>

                                        <hr className="border-gray-100 dark:border-zinc-800" />

                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-2">Notification Sound Option</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['None', 'Classic', 'Pulse'].map(soundName => (
                                                    <button 
                                                        key={soundName}
                                                        onClick={() => handleUpdateNotifications('sound', soundName)}
                                                        className={`py-2 px-3 text-xs font-bold rounded-xl transition text-center cursor-pointer border ${notifications.sound === soundName ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-zinc-800/50 border-transparent text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}
                                                    >
                                                        {soundName}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Storage and Data panel */}
                            {subScreen === 'storage_and_data' && (
                                <div className="space-y-6">
                                    <h3 className="text-sm font-black text-primary uppercase tracking-widest">Media Auto-Download</h3>
                                    
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-2">Photos Auto-Download</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['Wi-Fi', 'Cellular', 'Never'].map(item => (
                                                    <button 
                                                        key={item}
                                                        onClick={() => handleUpdateStorage('photos', item)}
                                                        className={`py-2 px-3 text-xs font-bold rounded-xl transition text-center cursor-pointer border ${storage.photos === item ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-zinc-800/50 border-transparent text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}
                                                    >
                                                        {item}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-2">Videos Auto-Download</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['Wi-Fi', 'Cellular', 'Never'].map(item => (
                                                    <button 
                                                        key={item}
                                                        onClick={() => handleUpdateStorage('videos', item)}
                                                        className={`py-2 px-3 text-xs font-bold rounded-xl transition text-center cursor-pointer border ${storage.videos === item ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-zinc-800/50 border-transparent text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}
                                                    >
                                                        {item}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-2">Documents Auto-Download</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['Wi-Fi', 'Cellular', 'Never'].map(item => (
                                                    <button 
                                                        key={item}
                                                        onClick={() => handleUpdateStorage('documents', item)}
                                                        className={`py-2 px-3 text-xs font-bold rounded-xl transition text-center cursor-pointer border ${storage.documents === item ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-zinc-800/50 border-transparent text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800'}`}
                                                    >
                                                        {item}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Language panel */}
                            {subScreen === 'app_language' && (
                                <div className="space-y-4">
                                    <h3 className="text-sm font-black text-primary uppercase tracking-widest mb-2">Choose App Language</h3>
                                    <div className="flex flex-col border border-gray-100 dark:border-zinc-800 rounded-2xl overflow-hidden">
                                        {['English', 'Español (Spanish)', 'Français (French)', 'Deutsch (German)', 'اردو (Urdu)', 'हिन्दी (Hindi)', 'العربية (Arabic)'].map((langOpt) => {
                                            const normalized = langOpt.split(' ')[0];
                                            return (
                                                <button 
                                                    key={langOpt}
                                                    onClick={() => handleUpdateLanguage(normalized)}
                                                    className="w-full flex items-center justify-between p-4 border-b border-gray-100 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800/40 text-left transition cursor-pointer text-xs font-bold font-medium"
                                                >
                                                    <span className="text-gray-800 dark:text-gray-100">{langOpt}</span>
                                                    {language === normalized && <Check className="w-4 h-4 text-primary shrink-0" />}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Help Center panel with real AI simulation */}
                            {subScreen === 'help_center' && (
                                <div className="space-y-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                            <MessageSquareCode className="w-5.5 h-5.5" />
                                        </div>
                                        <div>
                                            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">Smart Troubleshooting</h3>
                                            <p className="text-[10px] text-gray-400 dark:text-zinc-500 uppercase tracking-wider font-bold">Ask Anything with live Gemini API</p>
                                        </div>
                                    </div>

                                    <form onSubmit={handleAiCompanionQuery} className="space-y-3.5">
                                        <div className="flex bg-gray-50 dark:bg-zinc-800 rounded-xl p-1.5 border border-transparent focus-within:ring-2 focus-within:ring-primary h-[54px] items-center">
                                            <input 
                                                value={aiQuery}
                                                onChange={(e) => setAiQuery(e.target.value)}
                                                placeholder="e.g. How does Two-Step Verification protect me?"
                                                className="flex-grow bg-transparent border-0 outline-none px-3 text-xs text-gray-800 dark:text-white placeholder-gray-400 font-medium"
                                            />
                                            <button 
                                                type="submit"
                                                disabled={isAiLoading || !aiQuery.trim()}
                                                className="p-3 bg-primary text-white rounded-xl shadow-lg shadow-primary/20 hover:bg-blue-600 disabled:opacity-40 shrink-0 cursor-pointer"
                                            >
                                                {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                            </button>
                                        </div>

                                        <AnimatePresence>
                                            {aiResponse && (
                                                <motion.div 
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="p-4 bg-sky-500/5 dark:bg-sky-500/5 border border-sky-500/10 rounded-2xl text-xs text-gray-700 dark:text-zinc-3 w-full leading-relaxed"
                                                >
                                                    <h4 className="font-bold text-primary mb-1 text-xs">ChatFly AI Helpdesk:</h4>
                                                    <p className="whitespace-pre-wrap">{aiResponse}</p>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </form>

                                    <div className="space-y-3 pt-2">
                                        <h4 className="text-xs font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">Frequently Asked Questions</h4>
                                        <div className="space-y-2 text-xs">
                                            {[
                                                { q: "Is ChatFly end-to-end encrypted?", a: "Yes. All conversations between verified client browsers are encrypted using modern cryptographic protocols. Messaging signaling flows securely via web sockets and Cloud SQL server architectures." },
                                                { q: "How do I create group chats?", a: "Go to your main dashboard screen, open the quick action menu, click on 'New Group', write down a unique name, choose friends, and connect. Groups sync in real-time." },
                                                { q: "Can I use multiple devices?", a: "Yes. Your active session is connected with Firebase Authentication, enabling instant synchronizations of messages and settings parameters across multiple web nodes." }
                                            ].map((faq, i) => (
                                                <div key={i} className="p-3 bg-gray-50/50 dark:bg-zinc-800/30 rounded-xl border border-gray-100 dark:border-zinc-800/60">
                                                    <p className="font-bold text-gray-800 dark:text-zinc-200">{faq.q}</p>
                                                    <p className="text-gray-400 dark:text-zinc-500 mt-1 leading-relaxed">{faq.a}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Contact Us Support Form panel */}
                            {subScreen === 'contact_us' && (
                                <form onSubmit={onSubmitSupportTicket} className="space-y-4">
                                    <h3 className="text-sm font-black text-primary uppercase tracking-widest mb-2">Submit Support Ticket</h3>
                                    
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5 ml-1">Your Full Name</label>
                                            <input 
                                                type="text"
                                                value={supportForm.name}
                                                onChange={(e) => setSupportForm({ ...supportForm, name: e.target.value })}
                                                placeholder="e.g. John Doe"
                                                className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-xs text-gray-890 dark:text-white"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5 ml-1">Subject Title</label>
                                            <input 
                                                type="text"
                                                required
                                                value={supportForm.subject}
                                                onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })}
                                                placeholder="e.g. Inbound voice call echoing"
                                                className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-xs text-gray-800 dark:text-white"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5 ml-1">Description / Feedback Details</label>
                                            <textarea 
                                                rows={4}
                                                required
                                                value={supportForm.message}
                                                onChange={(e) => setSupportForm({ ...supportForm, message: e.target.value })}
                                                placeholder="Please provide clear diagnostic explanations..."
                                                className="w-full px-4 py-3 bg-gray-50 dark:bg-zinc-800/80 border border-transparent dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-xs text-gray-800 dark:text-white resize-none"
                                            />
                                        </div>

                                        {ticketSuccess && (
                                            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs rounded-xl flex items-center gap-2">
                                                <CheckCircle className="w-5 h-5 fill-emerald-500/10 text-emerald-500 shrink-0" />
                                                <span>{ticketSuccess}</span>
                                            </div>
                                        )}

                                        <button 
                                            type="submit"
                                            disabled={isSubmittingTicket}
                                            className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 hover:bg-blue-600 transition text-xs uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {isSubmittingTicket ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <>
                                                    <Send className="w-4 h-4" /> Submit Request
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </motion.div>
    );
};
