import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { aiApi, ChatMessageResponse } from '../../services/api';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  Bot,
  Sparkles,
  X,
  Send,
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
          ? 'Hello! I am your AutoMobil AI Vehicle Consultant powered by Google Gemini Flash. How can I help you explore our available showroom models, compare variants, or estimate financing today?'
          : 'Halo! Saya Konsultan Otomotif Cerdas AutoMobil berbasis Google Gemini Flash. Ada yang bisa saya bantu untuk menemukan mobil impian, membandingkan spesifikasi, atau simulasi kredit hari ini?',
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
            className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 font-semibold shadow-2xl hover:scale-105 transition-all border border-zinc-700/50 group"
          >
            <div className="relative">
              <Sparkles className="h-4 w-4 text-emerald-400 animate-pulse" />
            </div>
            <span className="text-xs tracking-tight">{t('ai.floatingBtn')}</span>
            <Badge variant="outline" className="text-[9px] font-mono px-1.5 py-0 border-zinc-600">
              AI
            </Badge>
          </button>
        </div>
      )}

      {/* Slide-over Luxury Floating Chat Window */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[95vw] sm:w-[420px] h-[580px] max-h-[85vh] flex flex-col rounded-[24px] border border-border bg-card shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200">
          {/* Header */}
          <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow-sm">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold leading-none">{t('ai.assistantTitle')}</h3>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                  Gemini Flash &bull; Strictly Read-Only
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="h-8 w-8 rounded-[10px] flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Suggestion Prompt Chips */}
          <div className="px-4 py-2 border-b border-border bg-muted/10 flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[10px]">
            <span className="text-muted-foreground shrink-0 font-mono text-[9px] uppercase">
              Saran:
            </span>
            <button
              onClick={() => handleSendMessage(t('ai.promptFamilySuv'))}
              className="px-2.5 py-1 rounded-full border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground whitespace-nowrap transition-colors"
            >
              SUV Keluarga 7-Seat
            </button>
            <button
              onClick={() => handleSendMessage(t('ai.promptLuxurySedan'))}
              className="px-2.5 py-1 rounded-full border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground whitespace-nowrap transition-colors"
            >
              Sedan Eksekutif
            </button>
            <button
              onClick={() => handleSendMessage(t('ai.promptLowDp'))}
              className="px-2.5 py-1 rounded-full border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground whitespace-nowrap transition-colors"
            >
              Simulasi DP Ringan
            </button>
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                >
                  <div
                    className={`max-w-[85%] rounded-[18px] px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-foreground text-background font-medium rounded-tr-sm'
                        : 'bg-muted/60 text-foreground border border-border/60 rounded-tl-sm whitespace-pre-wrap'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Kartu Rekomendasi Unit yang Ditemukan AI */}
                  {msg.recommendedVehicles && msg.recommendedVehicles.length > 0 && (
                    <div className="w-full space-y-2 mt-2">
                      <p className="text-[10px] font-mono font-semibold uppercase text-muted-foreground tracking-wider">
                        {t('ai.recommendation')}:
                      </p>
                      {msg.recommendedVehicles.map((car) => (
                        <div
                          key={car.id}
                          className="p-3 rounded-[16px] border border-border bg-card/80 hover:bg-muted/40 transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs truncate">{car.name}</h4>
                            <p className="text-[11px] font-mono font-semibold text-emerald-500 mt-0.5">
                              {formatRupiah(car.price)}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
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
                                navigate(`/vehicles/${car.id}`);
                              }}
                              className="h-7 text-[10px] px-2.5 rounded-[8px]"
                            >
                              Detail Unit
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <span className="text-[9px] text-muted-foreground/80 px-1 font-mono">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {/* Thinking / Typing Pulse */}
            {isThinking && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                <Bot className="h-3.5 w-3.5 animate-spin" />
                <span className="font-mono text-[11px]">{t('ai.thinking')}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Chat Input Form */}
          <div className="p-3 border-t border-border bg-card flex items-center gap-2">
            <Input
              type="text"
              placeholder={t('ai.inputPlaceholder')}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              disabled={isThinking}
              className="h-10 rounded-[12px] text-xs flex-1"
            />
            <Button
              size="sm"
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isThinking}
              className="h-10 w-10 p-0 rounded-[12px] shrink-0 font-bold"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
};
