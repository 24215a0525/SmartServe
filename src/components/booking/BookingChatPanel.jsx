import React, { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchBookingMessages,
  sendBookingMessage,
  subscribeToBookingMessages,
} from '../../services/smartserveApi';
import { formatRelativeTime } from '../../lib/formatters';

export default function BookingChatPanel({ bookingId }) {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!bookingId) return undefined;
    let active = true;

    fetchBookingMessages(bookingId)
      .then((rows) => {
        if (active) setMessages(rows);
      })
      .catch(() => {});

    const unsubscribe = subscribeToBookingMessages(bookingId, () => {
      fetchBookingMessages(bookingId)
        .then((rows) => {
          if (active) setMessages(rows);
        })
        .catch(() => {});
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [bookingId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !user) return;
    setSending(true);
    try {
      const created = await sendBookingMessage(bookingId, user.id, text.trim());
      setMessages((prev) => [...prev, created]);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-3xl border border-sand bg-ivory/90 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-olive" />
        <h3 className="font-display text-sm font-bold text-charcoal">Booking Coordination Chat</h3>
      </div>

      <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-warm-muted py-4 text-center">
            No messages yet. Share gate instructions or arrival notes here.
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === user?.id;
            return (
              <div
                key={msg.id}
                className={`rounded-2xl px-3.5 py-2.5 text-xs max-w-[85%] ${
                  isMine ? 'ml-auto bg-olive text-ivory' : 'bg-cream text-charcoal border border-sand'
                }`}
              >
                <div className="flex items-center justify-between gap-3 opacity-80 text-[10px] mb-0.5">
                  <span className="font-semibold">
                    {isMine ? profile?.full_name || 'You' : msg.sender?.full_name || 'Partner'}
                  </span>
                  <span>{formatRelativeTime(msg.created_at)}</span>
                </div>
                <p className="leading-relaxed">{msg.message}</p>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type an update..."
          className="ss-input py-2.5"
        />
        <button type="submit" disabled={sending || !text.trim()} className="ss-btn-olive py-2.5 px-4 shrink-0">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
