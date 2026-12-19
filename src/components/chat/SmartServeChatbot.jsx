import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, MessageCircle, Send, Sparkles, X } from 'lucide-react';

const QUICK_PROMPTS = [
  'My kitchen sink pipe is leaking',
  'How do I book an emergency service?',
  'How does AI recommendation work?',
  'How can I register as a professional?',
];

function generateAssistantReply(rawInput) {
  const q = rawInput.toLowerCase();

  // 1. Symptom / Service Category Identification
  if (/(leak|pipe|tap|sink|drain|flush|tank|geyser|plumb|water)/.test(q)) {
    return {
      text: 'It sounds like you need **Plumbing** (base ₹350, ~60 mins). You can take a photo of the leak during booking so the plumber arrives prepared.',
      link: { label: 'Book Plumbing →', to: '/customer/book?service=plumbing' },
    };
  }
  if (/(wire|wiring|switch|spark|mcb|short circuit|fan|light|power|electr)/.test(q)) {
    return {
      text: 'For wiring, MCB trips, switches, or power issues, choose **Electrical Work** (base ₹400, ~60 mins). If there is sparking or an outage, use **Emergency Dispatch**.',
      link: { label: 'Book Electrical →', to: '/customer/book?service=electrical' },
    };
  }
  if (/(ac|air condition|fridge|refrigerator|washing|microwave|cooling|appliance|repair)/.test(q)) {
    return {
      text: 'Choose **Appliance Repair** (base ₹550, ~75 mins) for AC servicing, fridge cooling issues, washing machines, or microwaves.',
      link: { label: 'Book Appliance Repair →', to: '/customer/book?service=appliance-repair' },
    };
  }
  if (/(clean|deep clean|kitchen|bathroom|sofa|floor|dust|sanitiz)/.test(q)) {
    return {
      text: 'Choose **Home Cleaning** (base ₹450, ~120 mins) for deep kitchen/bathroom sanitization, sofa cleaning, or full-home cleaning.',
      link: { label: 'Book Home Cleaning →', to: '/customer/book?service=cleaning' },
    };
  }
  if (/(paint|wall|damp|waterproof|putty|ceiling|primer)/.test(q)) {
    return {
      text: 'Choose **Painting** (base ₹650, ~180 mins) for interior/exterior painting, dampness waterproofing, or putty touch-ups.',
      link: { label: 'Book Painting →', to: '/customer/book?service=painting' },
    };
  }
  if (/(door|hinge|lock|wardrobe|wood|table|drawer|carpent|furniture)/.test(q)) {
    return {
      text: 'Choose **Carpentry** (base ₹450, ~90 mins) for door alignment, lock/hinge repairs, wardrobes, and custom woodwork.',
      link: { label: 'Book Carpentry →', to: '/customer/book?service=carpentry' },
    };
  }

  // 2. Booking, Emergency & Cancellations
  if (/(emergency|urgent|immediate)/.test(q)) {
    return {
      text: 'To request an **Emergency Booking**, go to Book a Service and select **Emergency Dispatch**. SmartServe filters for currently online, verified professionals near your locality or GPS coordinates (an emergency surcharge applies).',
      link: { label: 'Start Emergency Booking →', to: '/customer/book?emergency=1' },
    };
  }
  if (/(cancel|refund)/.test(q)) {
    return {
      text: 'Customers can cancel a booking from **My Bookings → View Details** anytime before work begins (`Pending`, `Accepted`, `On the Way`, or `Arrived`). Once `In Progress` starts after OTP verification, contact support or file a ticket under Complaints.',
      link: { label: 'View My Bookings →', to: '/customer/bookings' },
    };
  }

  // 3. AI Recommendation & Location Matching
  if (/(recommend|score|ai|algorithm|location|area|distance)/.test(q)) {
    return {
      text: 'SmartServe uses a transparent weighted scoring model (0–100): **25% Rating + 20% Distance/Locality + 20% Availability + 20% Skills + 15% Performance**. Unverified pros or pros outside your service area are excluded.',
      link: { label: 'Explore AI Recommendations →', to: '/customer/recommendations' },
    };
  }

  // 4. Camera & Live GPS
  if (/(camera|photo|image|upload|gps|track)/.test(q)) {
    return {
      text: 'During booking Step 2, you can snap a live photo with your device camera (`getUserMedia`) or upload an image file. Once a verified pro accepts and enables GPS sharing, you can track real coordinates on OpenStreetMap under **Live Tracking**.',
      link: { label: 'Explore Services →', to: '/services' },
    };
  }

  // 5. Professional Registration & Verification
  if (/(pro|professional|register|verify|verification|partner|earn)/.test(q)) {
    return {
      text: 'Skilled professionals can apply at **Professional Registration** (`/pro/register`) with their business address, coverage areas, services, pricing, and verification ID. Admins verify documents before professionals appear in customer bookings.',
      link: { label: 'Register as Professional →', to: '/pro/register' },
    };
  }

  // 6. Default helpful guide
  return {
    text: 'I am SmartServe’s rule-based assistant. Describe your household issue (e.g. "sink leaking" or "MCB tripping"), or ask about **normal/emergency bookings**, **cancellations**, **AI matching**, **live GPS tracking**, or **professional registration**.',
    link: { label: 'Browse All Services →', to: '/services' },
  };
}

export default function SmartServeChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hello! I am the **SmartServe Rule-Based Assistant**. Describe a home problem to find the right service, or ask about bookings, location matching, GPS tracking, or professional registration.',
      link: null,
    },
  ]);

  const sendMessage = (textToSend) => {
    const trimmed = String(textToSend || '').trim();
    if (!trimmed) return;

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    const reply = generateAssistantReply(trimmed);
    const botMsg = { id: `b-${Date.now() + 1}`, sender: 'bot', text: reply.text, link: reply.link };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div
          role="dialog"
          aria-label="SmartServe Assistant"
          className="w-[340px] sm:w-[380px] rounded-[1.75rem] border border-sand bg-ivory shadow-warm-lg overflow-hidden flex flex-col max-h-[540px]"
        >
          {/* Header */}
          <div className="bg-olive text-ivory px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-peach text-charcoal">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold leading-tight">SmartServe Assistant</p>
                <p className="text-[11px] text-ivory/75">Rule-Based FAQ & Service Guide</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl p-1.5 hover:bg-white/10 transition"
              aria-label="Close assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-ivory to-cream/50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed max-w-[88%] ${
                  m.sender === 'user'
                    ? 'ml-auto bg-olive text-ivory'
                    : 'bg-white border border-sand text-charcoal shadow-warm-sm'
                }`}
              >
                <p>{m.text.replace(/\*\*/g, '')}</p>
                {m.link && (
                  <Link
                    to={m.link.to}
                    onClick={() => setOpen(false)}
                    className="mt-2 inline-flex items-center gap-1 rounded-full bg-peach/45 px-3 py-1 text-[11px] font-bold text-charcoal hover:bg-peach transition"
                  >
                    <Sparkles className="h-3 w-3 text-terracotta-bright" />
                    {m.link.label}
                  </Link>
                )}
              </div>
            ))}

            {/* Quick Prompt Suggestions */}
            <div className="pt-1 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  className="rounded-full border border-sand bg-ivory px-2.5 py-1 text-[11px] font-medium text-olive hover:bg-cream transition"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="border-t border-sand bg-ivory p-3 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about services, booking, GPS..."
              className="ss-input py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="ss-btn-olive p-2.5 shrink-0"
              aria-label="Send question"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 rounded-full bg-olive px-5 py-3.5 text-sm font-bold text-ivory shadow-warm-lg hover:bg-olive-dark hover:-translate-y-0.5 transition"
          aria-label="Open SmartServe Assistant"
        >
          <MessageCircle className="h-5 w-5 text-peach" />
          <span>SmartServe Help</span>
        </button>
      )}
    </div>
  );
}
