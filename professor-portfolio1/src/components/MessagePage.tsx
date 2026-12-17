import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Search,
  Send,
  Paperclip,
  Smile,
  CheckCheck,
  Check,
  ExternalLink,
  ChevronLeft,
  UserCheck,
  ShieldCheck,
  Home,
  Users,
  Building2,
  GraduationCap,
  Image as ImageIcon,
  X,
  Clock,
  MoreVertical,
  Plus,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { Professor } from '../types';
import { INITIAL_PROFESSORS } from '../data/seedData';
import { authHeaders } from '../utils/authService';
import {
  fetchProfessorsFromFirestore,
  fetchConnectionsFromFirestore,
  fetchMessagesFromFirestore,
  saveMessagesToFirestore,
  buildThreadId
} from '../utils/firebase';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'contact';
  senderName: string;
  text: string;
  timestamp: string;
  imageUrl?: string;
  status?: 'sent' | 'delivered' | 'read';
}

interface MessagePageProps {
  professor: Professor;
  currentUser: Professor | null;
  onBackToProfile: () => void;
  onNavigateHome: () => void;
  onNavigateDirectory: () => void;
  onOpenLogin: () => void;
  onViewProfile?: (professorId: string) => void;
}

const POPULAR_EMOJIS = ['👋', '👍', '📄', '🎓', '🔬', '💡', '✨', '🙏', '🤝', '📚', '👏', '🎯'];

export const MessagePage: React.FC<MessagePageProps> = ({
  professor,
  currentUser,
  onBackToProfile,
  onNavigateHome,
  onNavigateDirectory,
  onOpenLogin,
  onViewProfile
}) => {
  // Connected professors list (ONLY connected people show up on the left side)
  const [connectedProfessors, setConnectedProfessors] = useState<Professor[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);

  // Active selected professor for chat
  const [activeProfId, setActiveProfId] = useState<string>(professor.id);

  // Left sidebar search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');

  // Chat message histories keyed by professor id
  const [chatHistories, setChatHistories] = useState<Record<string, ChatMessage[]>>({});

  // Input state
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Responsive mobile view toggle: 'list' | 'chat' (starts on list on mobile)
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 1. Load Connected Faculty & Synchronize with Database / Storage
  useEffect(() => {
    let isMounted = true;
    setLoadingContacts(true);

    fetch('/api/professors?limit=100')
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) throw new Error('Not JSON');
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        const all: Professor[] = data.professors || [];
        processContacts(all);
      })
      .catch(async () => {
        if (!isMounted) return;
        const remote = await fetchProfessorsFromFirestore();
        if (!isMounted) return;
        processContacts(remote.length > 0 ? remote : [...INITIAL_PROFESSORS]);
      })
      .finally(() => {
        if (isMounted) setLoadingContacts(false);
      });

    async function processContacts(all: Professor[]) {
      let connectedIds: string[] = [];
      if (currentUser?.id) {
        connectedIds = await fetchConnectionsFromFirestore(currentUser.id);
      }
      if (connectedIds.length === 0) {
        try {
          const raw = localStorage.getItem('prof_connected_ids');
          if (raw) connectedIds = JSON.parse(raw);
        } catch {}
      }

      // Filter: ONLY connected people show up in the left sidebar
      // plus the professor passed in props if navigated to from profile
      const connected = all.filter((p) => {
        if (currentUser && p.id === currentUser.id) return false;
        return p.isConnected === true || connectedIds.includes(p.id) || p.id === professor.id;
      });

      // Ensure the current active professor is in the list
      if (!connected.some((p) => p.id === professor.id)) {
        connected.unshift({ ...professor, isConnected: true });
      }

      // If list is still empty, include the passed professor
      if (connected.length === 0) {
        connected.push({ ...professor, isConnected: true });
      }

      setConnectedProfessors(connected);
      if (!activeProfId || !connected.some((p) => p.id === activeProfId)) {
        setActiveProfId(connected[0].id);
      }
    }

    return () => {
      isMounted = false;
    };
  }, [professor.id, currentUser]);

  // Active Professor Object
  const activeProfessor: Professor =
    connectedProfessors.find((p) => p.id === activeProfId) || professor;

  // 2. Initialize and load chat histories from localStorage & server
  useEffect(() => {
    const storageKey = `prof_chat_threads_${currentUser?.id || 'guest'}`;
    let loadedHistories: Record<string, ChatMessage[]> = {};

    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        loadedHistories = JSON.parse(stored);
      }
    } catch {}

    // Ensure active contact has default conversation seed if new
    if (!loadedHistories[activeProfessor.id] || loadedHistories[activeProfessor.id].length === 0) {
      loadedHistories[activeProfessor.id] = [
        {
          id: `seed-1-${activeProfessor.id}`,
          sender: 'contact',
          senderName: activeProfessor.name,
          text: `Greetings! Pleased to be connected on the Academic Faculty Network. Feel free to share your latest research preprint or propose project collaborations.`,
          timestamp: '10:41 am',
          status: 'read'
        }
      ];
    }

    setChatHistories((prev) => ({ ...loadedHistories, ...prev }));

    // Also fetch any existing server & Firestore messages for active professor
    const threadId = buildThreadId(currentUser?.id || 'guest', activeProfessor.id);
    fetchMessagesFromFirestore(threadId).then((remoteMsgs) => {
      if (remoteMsgs.length > 0) {
        setChatHistories((prev) => ({
          ...prev,
          [activeProfessor.id]: remoteMsgs as ChatMessage[]
        }));
      }
    });

    fetch(`/api/professors/${activeProfessor.id}/messages`, { headers: authHeaders() })
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        return res.ok && ct.includes('application/json') ? res.json() : null;
      })
      .then((data) => {
        if (data && data.messages && data.messages.length > 0) {
          const serverMsgs: ChatMessage[] = data.messages.map((m: any, idx: number) => ({
            id: m.id || `srv-${idx}`,
            sender: m.sender === 'user' ? 'user' : 'contact',
            senderName: m.senderName || activeProfessor.name,
            text: m.text || m.content || '',
            imageUrl: m.imageUrl,
            timestamp: m.timestamp || 'Just now',
            status: 'read'
          }));

          setChatHistories((prev) => {
            const merged = { ...prev, [activeProfessor.id]: serverMsgs };
            try {
              localStorage.setItem(storageKey, JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
      })
      .catch(() => {});
  }, [activeProfessor.id, currentUser?.id]);

  // Auto-scroll ONLY the inner message thread container (never scroll outer window)
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [chatHistories, activeProfId, isTyping]);

  // Ensure window stays at top when entering Messages view
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Current active messages
  const activeMessages: ChatMessage[] = chatHistories[activeProfessor.id] || [];

  // Filter connected contacts by search query & filter tab
  const filteredConnected = connectedProfessors.filter((p) => {
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.department?.toLowerCase().includes(q) ||
      p.institution?.toLowerCase().includes(q) ||
      p.designation?.toLowerCase().includes(q);

    if (filterTab === 'unread') {
      return matchesSearch && p.id !== activeProfessor.id;
    }
    return matchesSearch;
  });

  // Handle Send Message
  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText !== undefined ? customText : inputText).trim();
    if (!textToSend && !selectedImage) return;

    const newMsgId = `msg-${Date.now()}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMsg: ChatMessage = {
      id: newMsgId,
      sender: 'user',
      senderName: currentUser?.name || 'Academic Scholar',
      text: textToSend,
      imageUrl: selectedImage || undefined,
      timestamp,
      status: 'sent'
    };

    // Optimistically append message
    const updatedMessages = [...activeMessages, newMsg];
    const storageKey = `prof_chat_threads_${currentUser?.id || 'guest'}`;

    setChatHistories((prev) => {
      const next = { ...prev, [activeProfessor.id]: updatedMessages };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    setInputText('');
    setSelectedImage(null);
    setShowEmojiPicker(false);

    // Dispatch to Firestore & Backend
    const threadId = buildThreadId(currentUser?.id || 'guest', activeProfessor.id);
    saveMessagesToFirestore(threadId, updatedMessages);

    try {
      await fetch(`/api/professors/${activeProfessor.id}/messages`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          text: textToSend,
          senderName: currentUser?.name || 'Academic Scholar',
          senderId: currentUser?.id,
          imageUrl: selectedImage || undefined
        })
      });
    } catch (err) {
      console.error('Failed to post message to backend:', err);
    }

    // Mark message as delivered once it reaches the recipient (no automated reply)
    setTimeout(() => {
      setChatHistories((prev) => {
        const msgs = prev[activeProfessor.id] || [];
        const updated = msgs.map((m) =>
          m.status === 'sent' ? { ...m, status: 'delivered' as const } : m
        );
        const next = { ...prev, [activeProfessor.id]: updated };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
        return next;
      });
    }, 600);
  };

  // Handle Image Upload Attachment (max 3 MB)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      alert('Maximum file size must not exceed 3 MB. Please choose a smaller file.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Helper: Get Last Message Preview for Sidebar
  const getLastMessagePreview = (profId: string) => {
    const msgs = chatHistories[profId];
    if (!msgs || msgs.length === 0) {
      return { text: 'Connected on Faculty Network', time: '10:41 am', isUser: false };
    }
    const last = msgs[msgs.length - 1];
    return {
      text: last.imageUrl ? '📷 [Image Attachment]' : last.text,
      time: last.timestamp,
      isUser: last.sender === 'user'
    };
  };

  return (
    <div className="h-[calc(100vh-80px)] w-full bg-white text-[#403047] overflow-hidden flex flex-col">
      {/* Dedicated Two-Pane Messaging Container */}
      <div className="flex-1 min-h-0 w-full bg-white border-t border-[#EAE6ED] overflow-hidden flex flex-col md:flex-row">
        {/* ========================================================================= */}
        {/* LEFT SIDEBAR: CONNECTED PEOPLE CHAT LIST */}
        {/* ========================================================================= */}
        <div
          className={`w-full md:w-80 lg:w-96 flex flex-col min-h-0 h-full border-r border-[#EAE6ED] bg-white shrink-0 ${
            mobileView === 'chat' ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Sidebar Header */}
          <div className="p-4 border-b border-slate-200/80/80 flex items-center justify-between bg-white/70">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back();
                  } else {
                    onBackToProfile();
                  }
                }}
                aria-label="Back"
                title="Back"
                className="w-9 h-9 rounded-xl neu-btn-secondary text-[#403047] hover:text-[#54258A] flex items-center justify-center transition-all cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="w-9 h-9 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black shadow-xs">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-[#403047] tracking-tight flex items-center gap-2">
                  <span>Chats</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#54258A] border border-slate-200">
                    {connectedProfessors.length}
                  </span>
                </h2>
                <p className="text-[11px] text-gray-500 font-medium">Connected Colleagues Only</p>
              </div>
            </div>

            <button
              onClick={onNavigateDirectory}
              title="Connect with more faculty in Directory"
              className="p-2 rounded-xl neu-btn-secondary text-[#403047] hover:text-[#54258A] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Search Bar (WhatsApp Web style) */}
          <div className="p-3 border-b border-slate-200/80/60 bg-[#fff8fa]">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search or start a new chat"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-2xl text-xs font-semibold text-[#403047] placeholder:text-gray-400 focus:outline-none shadow-xs"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Pills (All / Unread) */}
            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => setFilterTab('all')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  filterTab === 'all'
                    ? 'bg-[#54258A] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-gray-600 hover:text-[#403047]'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('unread')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  filterTab === 'unread'
                    ? 'bg-[#54258A] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-gray-600 hover:text-[#403047]'
                }`}
              >
                Unread
              </button>
            </div>
          </div>

          {/* Connected Chats Scroll List */}
          <div className="flex-1 overflow-y-auto divide-y divide-purple-100/50">
            {loadingContacts ? (
              <div className="p-8 text-center text-xs text-gray-500 font-semibold space-y-2">
                <div className="w-6 h-6 border-2 border-[#54258A] border-t-transparent rounded-full animate-spin mx-auto" />
                <p>Loading connected faculty...</p>
              </div>
            ) : filteredConnected.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-xs font-bold text-[#403047]">No Connected Chats Found</h3>
                <p className="text-[11px] text-gray-500 max-w-xs mx-auto">
                  Only professors and colleagues you are connected with appear here. Connect with faculty members from their profiles.
                </p>
                <button
                  onClick={onNavigateDirectory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <span>Explore Directory</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              filteredConnected.map((contact) => {
                const isActive = contact.id === activeProfId;
                const lastPreview = getLastMessagePreview(contact.id);

                return (
                  <div
                    key={contact.id}
                    onClick={() => {
                      setActiveProfId(contact.id);
                      setMobileView('chat');
                    }}
                    className={`p-3.5 flex items-center gap-3 cursor-pointer transition-all ${
                      isActive
                        ? 'bg-[#ffeef5] border-l-4 border-[#54258A] shadow-inner'
                        : 'hover:bg-slate-50/50 bg-white/40'
                    }`}
                  >
                    {/* Contact Avatar with Online Badge */}
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-white shadow-xs">
                        <img
                          src={contact.avatar || '/assets/extracted/prof_academic_portrait.jpg'}
                          alt={contact.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                    </div>

                    {/* Contact Info & Last Message */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4
                          className={`text-xs sm:text-sm font-bold truncate ${
                            isActive ? 'text-[#54258A]' : 'text-[#403047]'
                          }`}
                        >
                          {contact.name}
                        </h4>
                        <span className="text-[10px] font-medium text-gray-400 shrink-0">
                          {lastPreview.time}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-gray-500 font-medium truncate flex items-center gap-1">
                          {lastPreview.isUser && (
                            <CheckCheck className="w-3.5 h-3.5 text-[#54258A] shrink-0" />
                          )}
                          <span className="truncate">{lastPreview.text}</span>
                        </p>

                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-md bg-slate-100/80 text-[#54258A] shrink-0">
                          Connected
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Sidebar Footer */}
          <div className="p-3 bg-white border-t border-slate-200/80 flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium text-[11px] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verified Direct Channel</span>
            </span>
            <button
              onClick={onNavigateDirectory}
              className="text-[#54258A] font-bold hover:underline cursor-pointer text-[11px]"
            >
              + Find Faculty
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT PANE: ACTIVE CHAT CONVERSATION */}
        {/* ========================================================================= */}
        <div
          className={`flex-1 flex flex-col min-h-0 h-full bg-white min-w-0 ${
            mobileView === 'list' ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Active Chat Top Header */}
          <div className="px-4 sm:px-6 py-3 bg-white border-b border-[#f6c9dc] flex items-center justify-between shadow-xs z-10">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile Back Button */}
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className="md:hidden p-1.5 -ml-1 rounded-xl neu-btn-secondary text-[#403047] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-xs">
                  <img
                    src={activeProfessor.avatar || '/assets/extracted/prof_academic_portrait.jpg'}
                    alt={activeProfessor.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#403047] truncate">
                    {activeProfessor.name}
                  </h3>
                  <span className="w-4 h-4 rounded-full bg-[#54258A] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 truncate flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-emerald-700 font-semibold">Active now</span>
                  <span>•</span>
                  <span className="truncate">
                    {activeProfessor.designation || 'Professor'}
                    {activeProfessor.department ? `, ${activeProfessor.department}` : ''}
                  </span>
                </p>
              </div>
            </div>

            {/* Header Right Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (onViewProfile) {
                    onViewProfile(activeProfessor.username || activeProfessor.id);
                  } else {
                    onBackToProfile();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl neu-btn-secondary text-[#403047] hover:text-[#54258A] text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#54258A]" />
                <span className="hidden sm:inline">View Profile</span>
              </button>
            </div>
          </div>

          {/* Chat Message Thread (WhatsApp Style Background & Bubbles) */}
          <div ref={messagesContainerRef} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#ffffff] relative">
            {/* Subtle Academic Doodle Watermark Style Pattern */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#54258A_1px,transparent_1px)] [background-size:16px_16px]" />

            {/* Date Badge */}
            <div className="flex justify-center">
              <span className="px-3.5 py-1 rounded-full bg-white/90 border border-slate-200/80 shadow-xs text-[11px] font-bold text-[#403047]">
                Today
              </span>
            </div>

            {/* Messages Loop */}
            {activeMessages.map((msg) => {
              const isUser = msg.sender === 'user';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-fadeIn`}
                >
                  <div
                    className={`relative p-3.5 max-w-[85%] sm:max-w-[70%] shadow-xs ${
                      isUser
                        ? 'bg-gradient-to-r from-[#54258A] to-[#403047] text-white rounded-2xl rounded-tr-xs'
                        : 'bg-white text-[#403047] border border-slate-200/80 rounded-2xl rounded-tl-xs'
                    }`}
                  >
                    {!isUser && (
                      <p className="text-[10px] font-black text-[#54258A] mb-1">
                        {activeProfessor.name}
                      </p>
                    )}

                    {/* Image Attachment Preview */}
                    {msg.imageUrl && (
                      <div className="mb-2 rounded-xl overflow-hidden border border-white/20 max-w-sm">
                        <img
                          src={msg.imageUrl}
                          alt="Attachment"
                          className="w-full max-h-60 object-cover"
                        />
                      </div>
                    )}

                    <p className="text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </p>

                    <div
                      className={`flex items-center justify-end gap-1 text-[10px] mt-1.5 ${
                        isUser ? 'text-purple-100' : 'text-gray-400'
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {isUser && (
                        msg.status === 'read' ? (
                          <CheckCheck className="w-3.5 h-3.5 text-sky-400 stroke-[2.5]" />
                        ) : msg.status === 'delivered' ? (
                          <CheckCheck className="w-3.5 h-3.5 text-gray-300 stroke-[2.5]" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-gray-300 stroke-[2.5]" />
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-center gap-2 animate-fadeIn">
                <div className="bg-white border border-slate-200/80 px-4 py-2.5 rounded-2xl rounded-tl-xs shadow-xs flex items-center gap-1.5 text-xs text-[#54258A] font-bold">
                  <span>{activeProfessor.name.split(' ')[0]} is typing</span>
                  <span className="flex gap-1 ml-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#54258A] animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#54258A] animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#54258A] animate-bounce [animation-delay:0.4s]" />
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Image Attachment Preview Box before Sending */}
          {selectedImage && (
            <div className="p-3 bg-white border-t border-slate-200/80 flex items-center gap-3">
              <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center text-xs"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <span className="text-xs font-semibold text-[#403047]">Image attached. Ready to send.</span>
            </div>
          )}

          {/* Emoji Picker Tray */}
          {showEmojiPicker && (
            <div className="p-2.5 bg-white border-t border-slate-200/80 flex flex-wrap gap-2 animate-fadeIn">
              {POPULAR_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setInputText((prev) => prev + emoji);
                    setShowEmojiPicker(false);
                  }}
                  className="text-lg hover:scale-125 transition-transform p-1 cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* Chat Message Input Bar (WhatsApp Web Style) */}
          <div className="p-3 sm:p-4 bg-white border-t border-[#f5c2d9] flex items-center gap-2 sm:gap-3">
            {/* Attachment Button */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach Document or Image"
              className="p-2.5 rounded-full neu-btn-secondary text-gray-500 hover:text-[#54258A] transition-all cursor-pointer shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            {/* Emoji Button */}
            <button
              type="button"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              title="Add Emoji"
              className="p-2.5 rounded-full neu-btn-secondary text-gray-500 hover:text-[#54258A] transition-all cursor-pointer shrink-0"
            >
              <Smile className="w-4 h-4" />
            </button>

            {/* Message Input Box */}
            <input
              type="text"
              placeholder={`Message ${activeProfessor.name}...`}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              className="flex-1 px-4 py-3 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-2xl text-xs sm:text-sm font-semibold text-[#403047] placeholder:text-gray-400 focus:outline-none shadow-xs"
            />

            {/* Send Message Button */}
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim() && !selectedImage}
              className={`p-3 rounded-2xl font-bold flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-md ${
                inputText.trim() || selectedImage
                  ? 'bg-[#54258A] hover:bg-[#54258A] text-white shadow-[#54258A]/25 active:scale-95'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none'
              }`}
            >
              <Send className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
