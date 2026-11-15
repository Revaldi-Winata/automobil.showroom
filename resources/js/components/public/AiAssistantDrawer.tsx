import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { aiApi, ChatMessageResponse } from '../../services/api';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  MessageSquareText,
  Loader2,
  X,
  Send,
  Car,
  Bot,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  recommendedVehicles?: ChatMessageResponse['recommendedVehicles'];
  timestamp: string;
}

export const AiAssistantDrawer: React.FC = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | undefined>(() => {
    return localStorage.getItem('automobil-ai-session') || undefined;
  });

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text:
        language === 'en'
          ? 'Hello! I am AutoChat, your virtual showroom assistant. How can I help you explore available models, check vehicle specifications, or calculate financing estimates today?'
          : 'Halo! Saya AutoChat, asisten showroom virtual AutoMobil. Ada yang bisa saya bantu terkait informasi unit mobil, rincian spesifikasi, atau simulasi kredit hari ini?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll ke pesan terbaru
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Handler Kirim Pesan
  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim() || isThinking) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsThinking(true);

    try {
      const response = await aiApi.chat({
        sessionId,
        message: textToSend.trim(),
      });

      if (response.sessionId && response.sessionId !== sessionId) {
        setSessionId(response.sessionId);
        localStorage.setItem('automobil-ai-session', response.sessionId);
      }

      const aiMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: response.reply,
        recommendedVehicles: response.recommendedVehicles,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        sender: 'assistant',
        text:
          language === 'en'
            ? 'Pardon, our AI service is experiencing high traffic. Please browse our vehicle catalog directly.'
            : 'Mohon maaf, layanan konsultasi AI sedang sibuk. Anda tetap dapat menjelajahi seluruh armada melalui katalog kendaraan kami.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <>
      {/* Floating Trigger Button (Bottom Right) */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-3 px-4 py-3 rounded-full bg-slate-900 hover:bg-black text-white font-bold shadow-xl hover:scale-105 active:scale-95 transition-all border border-slate-700 group cursor-pointer"
            aria-label="Tanya AutoChat Showroom"
          >
            <div className="relative flex items-center justify-center h-8 w-8 rounded-full bg-orange-600 text-white shadow-xs">
              <MessageSquareText className="h-4 w-4" />
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-slate-900" />
            </div>
            <div className="text-left">
              <p className="text-xs font-extrabold leading-none text-white tracking-tight">AutoChat</p>
              <p className="text-[10px] text-orange-400 font-medium leading-tight mt-0.5">Tanya Unit Mobil</p>
            </div>
          </button>
        </div>
      )}

      {/* Slide-over Luxury Floating Chat Window */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[95vw] sm:w-[420px] h-[580px] max-h-[85vh] flex flex-col rounded-[24px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-orange-600 flex items-center justify-center text-white font-bold shadow-xs">
                <MessageSquareText className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-none font-heading">
                    AutoChat
                  </h3>
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Asisten Showroom AutoMobil
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              aria-label="Tutup Chat"
              className="h-8 w-8 rounded-[10px] flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs bg-white dark:bg-slate-950">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                >
                  {isUser ? (
                    /* User Speech Bubble with directional tail to the top-right */
                    <div className="relative max-w-[85%] bg-orange-600 text-white rounded-2xl rounded-tr-none px-4 py-2.5 text-xs font-medium leading-relaxed shadow-xs">
                      {msg.text}
                      {/* Tarikan lancip ekor bubble user (kanan atas) */}
                      <span
                        className="absolute -right-1.5 top-0 w-0 h-0 border-t-[8px] border-t-orange-600 border-r-[8px] border-r-transparent"
                        aria-hidden="true"
                      />
                    </div>
                  ) : (
                    /* AI Speech Bubble with directional tail to the top-left */
                    <div className="flex items-start gap-2 max-w-[88%]">
                      <div className="h-6 w-6 rounded-full bg-orange-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                      <div className="relative bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-2xl rounded-tl-none px-4 py-2.5 text-xs leading-relaxed shadow-xs whitespace-pre-wrap">
                        {msg.text}
                        {/* Tarikan lancip ekor bubble AI (kiri atas) */}
                        <span
                          className="absolute -left-1.5 top-0 w-0 h-0 border-t-[8px] border-t-slate-100 dark:border-t-slate-800 border-l-[8px] border-l-transparent"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  )}

                  {/* Kartu Rekomendasi Unit yang Ditemukan AI */}
                  {msg.recommendedVehicles && msg.recommendedVehicles.length > 0 && (
                    <div className="w-full space-y-2 mt-2 pl-8">
                      <p className="text-[10px] font-mono font-semibold uppercase text-slate-500 tracking-wider">
                        Rekomendasi Unit Showroom:
                      </p>
                      {msg.recommendedVehicles.map((car) => (
                        <div
                          key={car.id}
                          className="p-3 rounded-[16px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-orange-300 transition-colors flex items-center justify-between gap-3 shadow-xs"
                        >
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs truncate text-slate-900 dark:text-white">{car.name}</h4>
                            <p className="text-[11px] font-mono font-semibold text-orange-600 dark:text-orange-400 mt-0.5">
                              {formatRupiah(car.price)}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                              <span>Tahun {car.year}</span>
                              <span>&bull;</span>
                              <span>{car.transmission}</span>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setIsOpen(false);
                                navigate(`/showroom/${car.id}`);
                              }}
                              className="h-7 text-[10px] px-2.5 rounded-[8px] border-orange-200 hover:bg-orange-50 hover:text-orange-600 text-orange-600 font-bold"
                            >
                              Detail Unit
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <span className={`text-[9px] text-slate-400 px-1 font-mono ${isUser ? 'text-right' : 'pl-8'}`}>
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {/* Thinking / Typing Pulse */}
            {isThinking && (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-2 pl-8">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-600" />
                <span className="font-mono text-[11px]">AutoChat sedang mencari data unit...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Chat Input Form (Clear, Unmistakable Input Area) */}
          <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1.5 font-medium px-1 flex items-center justify-between">
              <span>Ketik pertanyaan Anda di bawah:</span>
              <span className="font-mono text-[9px] text-slate-400">Tekan Enter untuk kirim</span>
            </div>
            <div className="flex items-center gap-2 bg-white dark:bg-slate-950 border-2 border-orange-500/70 focus-within:border-orange-500 rounded-[14px] p-1.5 shadow-xs transition-colors">
              <Input
                type="text"
                placeholder="Contoh: Rekomendasi SUV keluarga atau cicilan kredit..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={isThinking}
                className="h-9 rounded-[10px] border-0 shadow-none focus-visible:ring-0 text-xs px-2.5 flex-1 bg-transparent text-slate-900 dark:text-white"
              />
              <Button
                size="sm"
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isThinking}
                className="h-9 px-3.5 rounded-[10px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 transition-transform active:scale-95"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Kirim</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
