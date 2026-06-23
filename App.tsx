import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar.tsx';
import { ChatList } from './components/ChatList.tsx';
import { ChatWindow } from './components/ChatWindow.tsx';
import { User, NavItem, Message, MessageSender, ChatSettings } from './types.ts';
import { CallsScreen } from './components/CallsScreen.tsx';
import { UpdatesScreen } from './components/UpdatesScreen.tsx';
import { ProfileScreen } from './components/ProfileScreen.tsx';
import { BottomNavBar } from './components/BottomNavBar.tsx';
import { CommunitiesScreen } from './components/PublicChannelsScreen.tsx';
import { ThemeProvider } from './contexts/ThemeContext.tsx';
import { CallingScreen } from './components/CallingScreen.tsx';
import { AIVoiceCall } from './components/AIVoiceCall.tsx';
import { SelectContactScreen } from './components/StoriesScreen.tsx';
import { EditProfileScreen } from './components/EditProfileScreen.tsx';
import { StatusViewer } from './components/StatusViewer.tsx';
import { ChannelChatWindow } from './components/ChannelChatWindow.tsx';
import { NewCommunityScreen } from './components/NewCommunityScreen.tsx';
import { NewGroupScreen } from './components/NewGroupScreen.tsx';
import { AddNewContactModal } from './components/AddNewContact.tsx';
import { SettingsScreen } from './components/SettingsScreen.tsx';
import { AuthScreen } from './components/AuthScreen.tsx';
import { AppLogo } from './components/icons.tsx';
import { auth, onAuthStateChanged, signOut, db } from './firebase.ts';
import { collection, query, where, onSnapshot, setDoc, doc } from 'firebase/firestore';

const AI_USER: User = { 
  id: '1', 
  name: 'ChatFly AI', 
  avatar: 'https://picsum.photos/seed/ai_robot/200/200', 
  online: true, 
  lastMessage: 'Hi! I am your AI buddy.', 
  lastMessageTime: 'Now', 
  unreadCount: 0, 
  status: 'Always here to help ✨', 
  frame: 'cyber' 
};

const AppContent: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeScreen, setActiveScreen] = useState<NavItem>(NavItem.CHATS);
  const [dbUsers, setDbUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<User[]>([]);
  
  const users = [AI_USER, ...dbUsers, ...groups];

  const [currentUser, setCurrentUser] = useState<User>({
    id: 'me',
    name: 'Demo User',
    avatar: 'https://picsum.photos/seed/demo/200/200',
    online: true,
    status: 'Demo Mode 🚀',
    unreadCount: 0,
    lastMessage: '',
    lastMessageTime: ''
  });
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [viewingProfileUser, setViewingProfileUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<Record<string, Message[]>>({
    '1': [{ id: 1, text: "Hi! How can I help you?", sender: MessageSender.BOT, timestamp: '10:00 AM', type: 'text' }]
  });
  const [chatSettings, setChatSettings] = useState<Record<string, ChatSettings>>({});

  const [activeStatus, setActiveStatus] = useState<any | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSelectContact, setShowSelectContact] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showNewCommunity, setShowNewCommunity] = useState(false);
  const [showNewContact, setShowNewContact] = useState(false);
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  const [callingInfo, setCallingInfo] = useState<{ user: User; type: 'voice' | 'video' } | null>(null);

  // Monitor Firebase Authentication lifecycle
  useEffect(() => {
    let unsubscribeGroups: (() => void) | null = null;
    let unsubscribeCurrentUser: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const customUser: User = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          avatar: firebaseUser.photoURL || `https://picsum.photos/seed/${firebaseUser.uid}/200/200`,
          online: true,
          status: 'Hey there! I am using ChatFly ✨',
          unreadCount: 0,
          lastMessage: '',
          lastMessageTime: '',
          phone: '',
          frame: 'none',
          socialLinks: []
        };
        setCurrentUser(customUser);
        setIsLoggedIn(true);

        // Sync with live profile updates from Firestore
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          unsubscribeCurrentUser = onSnapshot(userDocRef, (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              setCurrentUser(prev => ({
                ...prev,
                name: data.name || prev.name,
                avatar: data.avatar || prev.avatar,
                status: data.status || prev.status,
                phone: data.phone || prev.phone || '',
                frame: data.frame || prev.frame || 'none',
                socialLinks: data.socialLinks || prev.socialLinks || []
              }));
            }
          });
        } catch (profileErr) {
          console.error("Firestore user profile listening failed:", profileErr);
        }

        // Fetch registered contacts from PostgreSQL (Cloud SQL)
        try {
          const idToken = await firebaseUser.getIdToken();
          const response = await fetch('/api/users', {
            headers: {
              'Authorization': `Bearer ${idToken}`
            }
          });
          if (response.ok) {
            const dbUsers = await response.json();
            const otherUsers: User[] = dbUsers
              .filter((u: any) => u.uid !== firebaseUser.uid)
              .map((u: any) => ({
                id: u.uid,
                name: u.name,
                avatar: u.avatar || `https://picsum.photos/seed/${u.uid}/200/200`,
                online: true,
                status: u.status || 'Hey there! I am using ChatFly',
                unreadCount: 0,
                lastMessage: '',
                lastMessageTime: '',
                phone: u.phone || '',
                frame: u.frame || 'none',
                socialLinks: u.socialLinks || []
              }));
            setDbUsers(otherUsers);
          }
        } catch (err) {
          console.error('Error loading users from Cloud SQL:', err);
        }

        // Live real-time listen to groups in Firestore where user is a participant
        try {
          const groupsQuery = query(
            collection(db, 'groups'),
            where('members', 'array-contains', firebaseUser.uid)
          );
          
          unsubscribeGroups = onSnapshot(groupsQuery, (snapshot) => {
            const liveGroups: User[] = snapshot.docs.map(doc => {
              const data = doc.data();
              return {
                id: doc.id,
                name: data.name,
                avatar: data.avatar || `https://picsum.photos/seed/${doc.id}/200/200`,
                online: true,
                lastMessage: data.lastMessage || 'Group created',
                lastMessageTime: data.lastMessageTime || 'Now',
                unreadCount: 0,
                status: `${data.members?.length || 0} participants`
              };
            });
            setGroups(liveGroups);
          });
        } catch (groupErr) {
          console.error("Failed to subscribe to groups collection:", groupErr);
        }

      } else {
        setIsLoggedIn(false);
        if (unsubscribeGroups) {
          unsubscribeGroups();
          unsubscribeGroups = null;
        }
        if (unsubscribeCurrentUser) {
          unsubscribeCurrentUser();
          unsubscribeCurrentUser = null;
        }
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeGroups) {
        unsubscribeGroups();
      }
      if (unsubscribeCurrentUser) {
        unsubscribeCurrentUser();
      }
    };
  }, []);

  if (!isLoggedIn) return <AuthScreen onLogin={() => setIsLoggedIn(true)} />;

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsLoggedIn(false);
      setShowProfile(false);
      setSelectedUser(null);
    } catch (err) {
      console.error('Failed to log out:', err);
    }
  };

  const handleMultiForward = (recipients: User[]) => {
    if (!forwardingMessage) return;
    
    const newConversations = { ...conversations };
    
    recipients.forEach(user => {
        const newMsg: Message = {
            ...forwardingMessage,
            id: Date.now() + Math.random(),
            sender: MessageSender.USER,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            forwardedFrom: selectedUser?.name || 'Chat'
        };
        newConversations[user.id] = [...(newConversations[user.id] || []), newMsg];
    });

    setConversations(newConversations);
    setForwardingMessage(null);
    setShowSelectContact(false);
    
    if (recipients.length > 0) {
        setSelectedUser(recipients[recipients.length - 1]);
    }
  };

  const handleUpdateChatSettings = (userId: string, settings: ChatSettings) => {
    setChatSettings(prev => ({ ...prev, [userId]: settings }));
  };

  const handleCreateGroup = async (name: string, members: string[]) => {
    const docId = `group_${Date.now()}`;
    const groupAvatar = `https://picsum.photos/seed/${name}/200/200`;
    const fullMembers = [currentUser.id, ...members];
    const groupDoc = {
      name,
      avatar: groupAvatar,
      members: fullMembers,
      lastMessage: 'Group created',
      lastMessageTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdBy: currentUser.id,
      createdAt: new Date().toISOString()
    };
    
    try {
      await setDoc(doc(db, 'groups', docId), groupDoc);
      const newGroup: User = {
        id: docId,
        name: name,
        avatar: groupAvatar,
        online: true,
        lastMessage: 'Group created',
        lastMessageTime: 'Now',
        unreadCount: 0,
        status: `${fullMembers.length} participants`
      };
      setShowNewGroup(false);
      setSelectedUser(newGroup);
    } catch (err) {
      console.error('Failed to save group to Firestore:', err);
    }
  };

  const handleAddContact = async (name: string, id: string, avatar?: string, email?: string) => {
    const currentUserInfo = auth.currentUser;
    if (currentUserInfo) {
      try {
        await setDoc(doc(db, 'users', currentUserInfo.uid, 'contacts', id), {
          uid: id,
          name: name,
          avatar: avatar || `https://picsum.photos/seed/${id}/200/200`,
          email: email || '',
          addedAt: new Date().toISOString()
        });
      } catch (err) {
        console.error('Failed to save contact link to Firestore:', err);
      }
    }

    if (dbUsers.some(u => u.id === id)) {
      setShowNewContact(false);
      setSelectedUser(dbUsers.find(u => u.id === id) || null);
      return;
    }

    const newContact: User = {
        id: id,
        name: name,
        avatar: avatar || `https://picsum.photos/seed/${id}/200/200`,
        online: true,
        lastMessage: 'Added as contact',
        lastMessageTime: 'Now',
        unreadCount: 0,
        status: 'Hey there!'
    };
    setDbUsers(prev => [newContact, ...prev]);
    setShowNewContact(false);
    setSelectedUser(newContact);
  };

  const handleCreateCommunity = (name: string, desc: string) => {
    console.log("Community Created:", name, desc);
    setShowNewCommunity(false);
    setActiveScreen(NavItem.COMMUNITIES);
  };

  const handleSaveProfile = async (updated: User) => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, {
        name: updated.name,
        avatar: updated.avatar,
        status: updated.status || 'Hey there! I am using ChatFly ✨',
        phone: updated.phone || '',
        frame: updated.frame || 'none',
        socialLinks: updated.socialLinks || []
      }, { merge: true });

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
          name: updated.name,
          avatar: updated.avatar,
          status: updated.status || 'Hey there! I am using ChatFly ✨'
        })
      });

      setShowEditProfile(false);
    } catch (err) {
      console.error("Failed to save profile updates:", err);
    }
  };

  const renderActiveScreen = () => {
    if (activeStatus) return <StatusViewer status={activeStatus} onClose={() => setActiveStatus(null)} />;
    if (showEditProfile) return <EditProfileScreen user={currentUser} onBack={() => setShowEditProfile(false)} onSave={handleSaveProfile} />;
    if (showProfile) return <ProfileScreen user={currentUser} onLogout={handleLogout} onBack={() => setShowProfile(false)} onEditProfile={() => setShowEditProfile(true)} isOwnProfile={true} />;
    if (showSettings) return <SettingsScreen onBack={() => setShowSettings(false)} />;
    if (viewingProfileUser) return <ProfileScreen user={viewingProfileUser} onBack={() => setViewingProfileUser(null)} isOwnProfile={false} onStartChat={(u) => { setViewingProfileUser(null); setSelectedUser(u); }} />;
    
    if (showNewGroup) return <NewGroupScreen contacts={users.filter(u => u.id !== '1')} onBack={() => setShowNewGroup(false)} onCreate={handleCreateGroup} />;
    if (showNewCommunity) return <NewCommunityScreen onBack={() => setShowNewCommunity(false)} onCreate={handleCreateCommunity} />;
    if (showNewContact) return <AddNewContactModal onClose={() => setShowNewContact(false)} onAdd={handleAddContact} />;

    if (showSelectContact || forwardingMessage) {
        return (
            <SelectContactScreen 
                onBack={() => { setShowSelectContact(false); setForwardingMessage(null); }} 
                users={users} 
                currentUser={currentUser} 
                isForwarding={!!forwardingMessage}
                onSelectContact={(u) => { 
                    setSelectedUser(u); 
                    setShowSelectContact(false); 
                }} 
                onMultiForward={handleMultiForward}
                onNewContact={() => setShowNewContact(true)} 
                onNewGroup={() => setShowNewGroup(true)} 
                onNewCommunity={() => setShowNewCommunity(true)} 
            />
        );
    }

    if (selectedUser) {
      return (
        <ChatWindow 
          user={selectedUser} 
          onBack={() => setSelectedUser(null)} 
          onStartCall={(u, t) => setCallingInfo({user: u, type: t})} 
          onForwardMessage={(msg) => setForwardingMessage(msg)}
          onViewProfile={(u) => setViewingProfileUser(u)}
          initialMessages={conversations[selectedUser.id] || []}
          onSaveMessages={(msgs) => setConversations(prev => ({...prev, [selectedUser.id]: msgs}))}
          settings={chatSettings[selectedUser.id]}
          onUpdateSettings={(s) => handleUpdateChatSettings(selectedUser.id, s)}
        />
      );
    }

    switch(activeScreen) {
        case NavItem.CHATS:
          return (
            <ChatList 
                users={users} 
                selectedUser={selectedUser} 
                onSelectUser={setSelectedUser} 
                onShowProfile={() => setShowProfile(true)} 
                onAddNewContact={() => setShowNewContact(true)} 
                onNewGroup={() => setShowNewGroup(true)}
                onNewCommunity={() => setShowNewCommunity(true)}
                onShowSettings={() => setShowSettings(true)}
                onAIStart={() => setSelectedUser(AI_USER)} 
            />
          );
        case NavItem.UPDATES: return <UpdatesScreen currentUser={currentUser} onOpenStatus={setActiveStatus} onOpenChannel={() => {}} />;
        case NavItem.COMMUNITIES: return <CommunitiesScreen onCreateNew={() => setShowNewCommunity(true)} />;
        case NavItem.CALLS: return <CallsScreen />;
        default: return null;
    }
  };

  const showNav = !activeStatus && !showProfile && !showSettings && !viewingProfileUser && !showSelectContact && !selectedUser && !forwardingMessage && !showNewGroup && !showNewCommunity && !showNewContact;

  return (
    <div className="h-[100dvh] w-full bg-white dark:bg-zinc-950 flex flex-col overflow-hidden">
        <div className="relative w-full h-full bg-white dark:bg-zinc-900 flex flex-col overflow-hidden">
            <div className={`flex-grow relative overflow-hidden flex flex-col ${showNav ? 'pb-[70px]' : 'pb-0'}`}>
                {renderActiveScreen()}
            </div>
            {showNav && <BottomNavBar activeItem={activeScreen} onItemClick={setActiveScreen} />}
            {callingInfo && <CallingScreen user={callingInfo.user} type={callingInfo.type} onClose={() => setCallingInfo(null)} />}
        </div>
    </div>
  );
};

const App: React.FC = () => <ThemeProvider><AppContent /></ThemeProvider>;
export default App;
