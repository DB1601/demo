import { useState, useRef, useEffect } from 'react';
import { chatAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { MessageCircle, X, Send, Bot, User, Loader2, Sparkles, ChevronDown } from 'lucide-react';

const SUGGESTIONS = [
  'What are seasonal vegetables right now? 🥬',
  'How do community orders work? ⚡',
  'How do I list my product?',
  'Tips for pricing my crops 💰',
];

export default function ChatBot() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'bot', text: `Namaste${user?.name ? ` ${user.name.split(' ')[0]}` : ''}! 🌾 I'm FreshBot, your farming assistant. How can I help you today?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setUnread(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');

    const userMsg = { role: 'user', text: msg };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      // Send last 10 messages as history for context
      const history = messages.slice(-10);
      const { reply } = await chatAPI.send(msg, history);
      const botMsg = { role: 'bot', text: reply };
      setMessages(prev => [...prev, botMsg]);
      if (!open) setUnread(n => n + 1);
    } catch {
      setMessages(prev => [...prev, {
        role: 'bot',
        text: "Sorry, I couldn't connect right now 😔 Please try again!"
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  // Don't show if not logged in
  if (!user) return null;

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 active:scale-95
          ${open ? 'bg-surface-800 border border-white/10' : 'bg-primary-500 hover:bg-primary-400 shadow-primary-500/30'}`}
        aria-label="Open FreshBot">
        {open
          ? <ChevronDown className="w-6 h-6 text-white" />
          : <>
              <MessageCircle className="w-6 h-6 text-white" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center">
                  {unread}
                </span>
              )}
            </>}
      </button>

      {/* Chat panel */}
      <div className={`fixed bottom-24 right-6 z-40 w-[340px] sm:w-[380px] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-white/[0.08] transition-all duration-300 origin-bottom-right
        ${open ? 'scale-100 opacity-100 pointer-events-auto' : 'scale-90 opacity-0 pointer-events-none'}`}
        style={{ maxHeight: '520px', background: 'hsl(220 20% 8%)' }}>

        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-white/[0.06] bg-surface-900/80 flex-shrink-0">
          <div className="w-9 h-9 rounded-xl bg-primary-500/20 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white">FreshBot</p>
            <p className="text-[10px] text-primary-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse" />
              Powered by Gemini AI
            </p>
          </div>
          <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/5 text-surface-400 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth" style={{ minHeight: 0 }}>
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 animate-fade-in ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              {/* Avatar */}
              <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-bold
                ${msg.role === 'bot' ? 'bg-primary-500/20 text-primary-400' : 'bg-surface-700 text-surface-300'}`}>
                {msg.role === 'bot' ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
              </div>
              {/* Bubble */}
              <div className={`max-w-[78%] px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
                ${msg.role === 'bot'
                  ? 'bg-surface-800 text-surface-100 rounded-tl-sm'
                  : 'bg-primary-500 text-white rounded-tr-sm'}`}>
                {msg.text}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="flex gap-2 animate-fade-in">
              <div className="w-7 h-7 rounded-full bg-primary-500/20 flex items-center justify-center">
                <Bot className="w-3.5 h-3.5 text-primary-400" />
              </div>
              <div className="bg-surface-800 px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions (only on first message) */}
        {messages.length === 1 && (
          <div className="px-4 pb-3 flex flex-wrap gap-1.5 flex-shrink-0">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)}
                className="text-[10px] px-2.5 py-1.5 rounded-full bg-surface-800 hover:bg-surface-700 border border-white/[0.06] text-surface-300 hover:text-white transition-all">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-3 border-t border-white/[0.06] flex gap-2 flex-shrink-0 bg-surface-900/50">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about crops, prices, orders..."
            rows={1}
            className="flex-1 bg-surface-800 border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white placeholder-surface-500 resize-none focus:outline-none focus:border-primary-500/50 transition-colors"
            style={{ maxHeight: '80px' }}
          />
          <button onClick={() => send()}
            disabled={!input.trim() || loading}
            className="w-9 h-9 rounded-xl bg-primary-500 hover:bg-primary-400 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-95 flex-shrink-0 self-end">
            {loading
              ? <Loader2 className="w-4 h-4 text-white animate-spin" />
              : <Send className="w-4 h-4 text-white" />}
          </button>
        </div>
      </div>
    </>
  );
}
