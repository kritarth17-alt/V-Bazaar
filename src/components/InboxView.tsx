import React, { useEffect, useRef, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Flag,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  deleteConversationAsOwner,
  sendPrivateMessage,
} from '../lib/marketplace';
import {
  type ChatMessage,
  type Conversation,
  formatInr,
  formatTimestamp,
  VALIDATION_LIMITS,
} from '../types';

interface InboxViewProps {
  initialConversationId: string | null;
  onOpenListingById: (listingId: string) => void;
  onBrowseMarketplace: () => void;
  onReportUser: (target: { type: 'user'; id: string; label: string }) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export const InboxView: React.FC<InboxViewProps> = ({
  initialConversationId,
  onOpenListingById,
  onBrowseMarketplace,
  onReportUser,
  onNotify,
}) => {
  const { profile } = useAuth();
  const uid = profile?.uid;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [activeConvId, setActiveConvId] = useState<string | null>(initialConversationId);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingConv, setDeletingConv] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialConversationId) {
      setActiveConvId(initialConversationId);
    }
  }, [initialConversationId]);

  useEffect(() => {
    if (!uid) return;
    setLoadingConvs(true);
    const path = 'conversations';
    const q = query(
      collection(db, path),
      where('participantIds', 'array-contains', uid),
      limit(50),
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Conversation, 'id'>),
          }))
          .sort((a, b) => {
            const aSec = a.lastMessageAt?.seconds ?? a.createdAt?.seconds ?? 0;
            const bSec = b.lastMessageAt?.seconds ?? b.createdAt?.seconds ?? 0;
            return bSec - aSec;
          });
        setConversations(items);
        setLoadingConvs(false);

        setActiveConvId((prev) => {
          if (prev && items.some((c) => c.id === prev)) return prev;
          return items[0]?.id ?? null;
        });
      },
      (error) => {
        setLoadingConvs(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [uid]);

  const activeConversation =
    conversations.find((c) => c.id === activeConvId) || null;

  useEffect(() => {
    if (!uid || !activeConvId) {
      setMessages([]);
      return;
    }

    setLoadingMsgs(true);
    const path = `conversations/${activeConvId}/messages`;
    const q = query(
      collection(db, 'conversations', activeConvId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(200),
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          })),
        );
        setLoadingMsgs(false);
      },
      (error) => {
        setLoadingMsgs(false);
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('Missing or insufficient permissions')) {
          setMessages([]);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [uid, activeConvId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConvId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !activeConversation) return;
    const text = draft.trim();
    if (!text) return;

    setSending(true);
    try {
      await sendPrivateMessage(activeConversation.id, uid, text);
      setDraft('');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to send message. Please try again.',
        'error',
      );
    } finally {
      setSending(false);
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeConversation || activeConversation.sellerId !== uid) return;
    setDeletingConv(true);
    try {
      await deleteConversationAsOwner(activeConversation.id);
      setShowDeleteConfirm(false);
      setActiveConvId(null);
      onNotify('Conversation permanently deleted for both participants.', 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to delete conversation.',
        'error',
      );
    } finally {
      setDeletingConv(false);
    }
  };

  if (loadingConvs) {
    return (
      <div className="bg-white rounded-[32px] p-12 flex flex-col items-center justify-center gap-3 text-[#676F66] shadow-[0_10px_32px_rgba(12,14,12,0.05)]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0C0E0C]" />
        <p className="text-sm font-medium">Loading your private inbox...</p>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="bg-white rounded-[32px] p-12 text-center max-w-xl mx-auto space-y-4 shadow-[0_10px_32px_rgba(12,14,12,0.05)]">
        <div className="w-14 h-14 rounded-full bg-[#F3F5F0] text-[#0C0E0C] flex items-center justify-center mx-auto">
          <MessageSquare className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold text-[#0C0E0C]">
            No conversations yet
          </h2>
          <p className="text-sm text-[#676F66] leading-relaxed">
            When you click <strong>Message Seller</strong> on any item—or a student messages you
            about one of your listings—your private 1-to-1 chat appears here.
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseMarketplace}
          className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] transition-colors cursor-pointer"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  const isListingOwner = activeConversation?.sellerId === uid;
  const peerName = activeConversation
    ? isListingOwner
      ? activeConversation.buyerName
      : activeConversation.sellerName
    : '';
  const peerHostel = activeConversation
    ? isListingOwner
      ? activeConversation.buyerHostel
      : activeConversation.sellerHostel
    : '';
  const peerUid = activeConversation
    ? isListingOwner
      ? activeConversation.buyerId
      : activeConversation.sellerId
    : '';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0E0C]">
          Private Inbox
        </h1>
        <p className="text-sm text-[#676F66] mt-1">
          Only you and the other student can view each listing conversation. Emails are never
          revealed.
        </p>
      </div>

      <div className="bg-white rounded-[32px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px] shadow-[0_14px_40px_rgba(12,14,12,0.06)]">
        {/* Conversations Sidebar */}
        <aside
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#ECEFE9] flex flex-col ${
            activeConversation ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-5 py-4 border-b border-[#ECEFE9] flex items-center justify-between">
            <span className="text-xs font-bold text-[#0C0E0C]">
              Conversations ({conversations.length})
            </span>
          </div>
          <div className="divide-y divide-[#F0F2ED] overflow-y-auto flex-1 max-h-[600px]">
            {conversations.map((conv) => {
              const owner = conv.sellerId === uid;
              const otherName = owner ? conv.buyerName : conv.sellerName;
              const otherHostel = owner ? conv.buyerHostel : conv.sellerHostel;
              const selected = conv.id === activeConvId;

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveConvId(conv.id)}
                  className={`w-full text-left p-4 flex gap-3 transition-colors cursor-pointer ${
                    selected ? 'bg-[#EFF3EC]' : 'hover:bg-[#F7F9F5]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl overflow-hidden bg-[#F3F5F0] shrink-0">
                    {conv.listingPhoto ? (
                      <img
                        src={conv.listingPhoto}
                        alt={conv.listingTitle}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#676F66]">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-[#0C0E0C] truncate">{otherName}</p>
                      <span className="font-mono text-[11px] text-[#676F66] tabular-nums shrink-0">
                        {formatTimestamp(conv.lastMessageAt || conv.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#2D4728] font-semibold truncate">
                      {conv.listingTitle} · {formatInr(conv.listingPrice)}
                    </p>
                    <p className="text-xs text-[#676F66] truncate">
                      {conv.lastMessageText
                        ? conv.lastMessageSenderId === uid
                          ? `You: ${conv.lastMessageText}`
                          : conv.lastMessageText
                        : `${otherHostel} · ${owner ? 'Buyer inquiry' : 'Your inquiry'}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Chat Thread */}
        <section
          className={`lg:col-span-8 flex flex-col h-[600px] ${
            activeConversation ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activeConversation ? (
            <>
              {/* Thread Header */}
              <div className="px-4 sm:px-6 py-4 border-b border-[#ECEFE9] flex items-center justify-between gap-3 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveConvId(null)}
                    aria-label="Back to conversations"
                    className="lg:hidden w-9 h-9 rounded-full bg-[#F3F5F0] text-[#0C0E0C] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-[#0C0E0C] truncate">{peerName}</h2>
                      <span className="text-xs text-[#676F66] shrink-0">
                        · {peerHostel} ({isListingOwner ? 'Buyer' : 'Seller'})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenListingById(activeConversation.listingId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D4728] hover:underline truncate max-w-full cursor-pointer"
                    >
                      <span className="truncate">{activeConversation.listingTitle}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        ({formatInr(activeConversation.listingPrice)})
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onReportUser({ type: 'user', id: peerUid, label: peerName })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F5F0] text-xs font-semibold text-[#676F66] hover:text-[#B42318] transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Report</span>
                  </button>

                  {isListingOwner && (
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#B42318]/10 text-xs font-semibold text-[#B42318] hover:bg-[#B42318]/18 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete chat</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-[#F3F5F0]">
                <div className="text-center text-[11px] text-[#676F66] py-1">
                  Private chat for <strong>{activeConversation.listingTitle}</strong>. Arrange
                  payment &amp; handoff in person on campus.
                </div>

                {loadingMsgs ? (
                  <div className="py-12 flex justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-[#0C0E0C]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center space-y-1">
                    <p className="text-sm font-semibold text-[#0C0E0C]">Start the conversation</p>
                    <p className="text-xs text-[#676F66]">
                      Ask about item availability, condition, or suggest a VIT-AP meetup time.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === uid;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] sm:max-w-[74%] rounded-3xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-xs ${
                            isMine
                              ? 'bg-[#172818] text-white rounded-br-lg'
                              : 'bg-white text-[#0C0E0C] rounded-bl-lg'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="mt-1 px-1.5 font-mono text-[10px] text-[#676F66] tabular-nums">
                          {formatTimestamp(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3.5 sm:p-4 border-t border-[#ECEFE9] bg-white flex items-center gap-2.5"
              >
                <label htmlFor="chat-message-input" className="sr-only">
                  Write a private message
                </label>
                <textarea
                  id="chat-message-input"
                  rows={1}
                  maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendMessage(e);
                    }
                  }}
                  placeholder={`Message ${peerName}...`}
                  className="flex-1 resize-none px-4 py-2.5 rounded-full bg-[#F3F5F0] text-sm text-[#0C0E0C] placeholder:text-[#8E968D] focus:bg-[#ECEFE9] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0C0E0C] text-white text-sm font-semibold hover:bg-[#23381F] disabled:opacity-45 transition-colors cursor-pointer shrink-0"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-[#676F66]">
              Select a conversation from the left to view chat history.
            </div>
          )}
        </section>
      </div>

      {/* Listing Owner Delete Conversation Confirmation Dialog */}
      {showDeleteConfirm && activeConversation && isListingOwner && (
        <div
          className="fixed inset-0 z-50 bg-[#0C0E0C]/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-conv-title"
        >
          <div className="bg-white rounded-[28px] max-w-md w-full p-7 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-[#B42318]/10 text-[#B42318] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2
                  id="delete-conv-title"
                  className="font-display text-xl font-bold text-[#0C0E0C]"
                >
                  Delete conversation for both participants?
                </h2>
                <p className="text-sm text-[#676F66] leading-relaxed">
                  As the listing owner, deleting this chat will permanently remove the entire
                  conversation and message history for{' '}
                  <strong className="text-[#0C0E0C]">both you and {peerName}</strong>. This action
                  cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingConv}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-5 py-2.5 rounded-full bg-[#F3F5F0] text-sm font-semibold text-[#0C0E0C] hover:bg-[#E4E7E0] cursor-pointer"
              >
                Keep conversation
              </button>
              <button
                type="button"
                disabled={deletingConv}
                onClick={() => void handleDeleteConversation()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B42318] text-white text-sm font-semibold hover:bg-[#912018] disabled:opacity-60 cursor-pointer"
              >
                {deletingConv && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete for both
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
