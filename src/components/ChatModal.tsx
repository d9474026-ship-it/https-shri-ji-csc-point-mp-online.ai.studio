import React, { useEffect, useRef, useState } from 'react';
import { X, Send } from 'lucide-react';
import { ChatMessage, Lang, ServiceItem, SiteConfig } from '../types';

interface ChatModalProps {
  isOpen: boolean;
  lang: Lang;
  config: SiteConfig;
  services: ServiceItem[];
  onClose: () => void;
}

const CHAT_KEY = 'shriji_chat_v2';

export const ChatModal: React.FC<ChatModalProps> = ({
  isOpen,
  lang,
  config,
  services,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(CHAT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        who: 'bot',
        text: '🙏 नमस्ते! श्री जी CSC पॉइंट & MP Online में आपका स्वागत है। आप यहाँ किसी भी सेवा, दस्तावेज या समय के बारे में पूछ सकते हैं।',
        time: 'अभी',
      },
    ];
  });
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [isOpen, messages]);

  if (!isOpen) return null;

  const getAutoReply = (txt: string): string => {
    const q = txt.toLowerCase();
    if (
      q.includes('समय') ||
      q.includes('पता') ||
      q.includes('time') ||
      q.includes('address')
    ) {
      return `🕒 समय: ${config.timingsHi}\n📍 पता: ${config.addressHi}\n📞 संपर्क: ${config.phonePrimary}, ${config.phoneSecondary}`;
    }

    const visible = services.filter((s) => !s.hidden);
    const match = visible.find((s) =>
      `${s.hi} ${s.en} ${s.kw}`
        .toLowerCase()
        .split(/\s+/)
        .some((k) => k.length > 2 && q.includes(k))
    );

    if (match) {
      return `✅ ${match.hi} के लिए आवश्यक दस्तावेज:\n• ${match.docs.join('\n• ')}\n\nदुकानदार से बात करने के लिए नीचे क्लिक करें:`;
    }

    return `आपका मैसेज तैयार है! ${config.propHi} को भेजने के लिए नीचे WhatsApp या SMS चुनें:`;
  };

  const sendMessage = (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;
    const time = new Date().toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const appended: ChatMessage[] = [
      ...messages,
      { who: 'user', text: clean, time },
      { who: 'bot', text: getAutoReply(clean), time, forwardText: clean },
    ];
    const next = appended.slice(-30);
    setMessages(next);
    localStorage.setItem(CHAT_KEY, JSON.stringify(next));
    setInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[78vh] max-h-[600px] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
          <div>
            <h3 className="text-base font-bold">
              {lang === 'hi'
                ? '💬 श्री जी सहायता केंद्र'
                : '💬 Shri Ji Help Desk'}
            </h3>
            <p className="text-xs text-blue-100">
              {lang === 'hi'
                ? 'तुरंत दस्तावेज जानें या दुकानदार को मैसेज भेजें'
                : 'Instant document info or send message to shop owner'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4"
        >
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line ${
                m.who === 'user'
                  ? 'ml-auto rounded-br-xs bg-[#0a2463] text-white'
                  : 'mr-auto rounded-bl-xs border border-slate-200 bg-white text-slate-800'
              }`}
            >
              <div>{m.text}</div>
              {m.forwardText && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(
                      `🙏 नमस्ते श्री जी CSC पॉइंट,\nमेरा मैसेज: ${m.forwardText}`
                    )}`}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    📲 WhatsApp
                  </a>
                  <a
                    href={`sms:${config.phonePrimary}?body=${encodeURIComponent(
                      `Shri Ji CSC: ${m.forwardText}`
                    )}`}
                    className="rounded-lg bg-orange-600 px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    ✉️ SMS
                  </a>
                  <a
                    href={`tel:${config.phonePrimary}`}
                    className="rounded-lg bg-[#0a2463] px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    📞 कॉल
                  </a>
                </div>
              )}
              <span className="mt-1 block text-[10px] opacity-65 tabular-nums">
                {m.time}
              </span>
            </div>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto border-t border-slate-200 bg-white px-3 py-2">
          {[
            'दुकान खुलने का समय और पता क्या है?',
            'किसान कृषि यंत्र योजना के दस्तावेज बताएं',
            'आयुष्मान कार्ड के लिए क्या दस्तावेज लगेंगे?',
            'खसरा नकल व जमीन के काम की जानकारी चाहिए',
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#0a2463] hover:bg-blue-100 cursor-pointer"
            >
              {q.slice(0, 22)}...
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
        >
          <input
            type="text"
            required
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'hi' ? 'यहाँ अपना मैसेज लिखें...' : 'Type your message...'
            }
            className="min-h-[44px] flex-1 rounded-xl border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white hover:bg-orange-700 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {lang === 'hi' ? 'भेजें' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};
