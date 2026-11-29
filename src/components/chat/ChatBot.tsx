'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Send,
  X,
  Maximize2,
  Minimize2,
  Sparkles,
  ArrowUpRight,
  Upload,
  Lock,
  Flag,
  Ticket,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useToast } from '@/components/ui/Toast';
import type { ChatMessage, UserRole } from '@/lib/types';

const STARTER_CHIPS: Record<UserRole, string[]> = {
  STUDENT: [
    'What are campus placement rules & Dream tiers?',
    'Mera CTC aur monthly in-hand break down karo',
    'How do I verify or report a fake offer letter?',
  ],
  TEACHER: [
    'Show my branch placement counts & pending verifications',
    'Which students need NOC reminders?',
    'Draft a branch verification reminder message',
  ],
  STAFF_TPO: [
    'Summarize pending verifications & high-risk offers',
    'List open policy violations & escalated tickets',
    'Draft an official campus placement circular',
  ],
  HR_COMPANY: [
    'How does corporate domain verification work?',
    'How do I check candidate cross-offer consent?',
    'How are signed offers pushed to students?',
  ],
  ADMIN: [
    'Summarize active fraud reports & 88/100 case',
    'Check blacklist appeals status',
    'Verify SHA-256 audit chain integrity',
  ],
};

const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: 'Student Mode',
  TEACHER: 'Teacher Mode',
  STAFF_TPO: 'TPO Staff Mode',
  HR_COMPANY: 'HR / Company Mode',
  ADMIN: 'Admin Tribunal Mode',
};

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-bold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export default function ChatBot() {
  const {
    currentRole,
    setCurrentRole,
    selectedBranch,
    selectedStudentId,
    chatOpen,
    setChatOpen,
    setStudentTab,
    setReportFakeOpen,
    isDarkMode,
    triggerRefresh,
  } = useApp();
  const { showToast } = useToast();

  const [expanded, setExpanded] = useState(false);
  const [messagesByRole, setMessagesByRole] = useState<Record<string, ChatMessage[]>>({});
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [modelStatus, setModelStatus] = useState<{ label: string; fallback: boolean }>({
    label: 'Gemma 4 Connected',
    fallback: false,
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const messages = messagesByRole[currentRole] || [];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, sending, currentRole]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessagesByRole((prev) => ({ ...prev, [currentRole]: nextMessages }));
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/helpdesk/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          role: currentRole,
          branch: selectedBranch,
          studentId: selectedStudentId,
        }),
      });
      const data = await res.json();
      setModelStatus({
        label: data.fallback ? 'Local Copilot' : 'Gemma 4 Connected',
        fallback: Boolean(data.fallback),
      });
      setMessagesByRole((prev) => ({
        ...prev,
        [currentRole]: [
          ...nextMessages,
          { role: 'assistant', content: data.reply || 'Unable to reply right now.' },
        ],
      }));
    } catch {
      setMessagesByRole((prev) => ({
        ...prev,
        [currentRole]: [
          ...nextMessages,
          {
            role: 'assistant',
            content: 'Network error reaching Helpdesk API. Please try again or escalate to TPO Staff.',
          },
        ],
      }));
    } finally {
      setSending(false);
    }
  };

  const handleEscalate = async () => {
    setEscalating(true);
    try {
      const historyToSend: ChatMessage[] =
        messages.length > 0
          ? messages
          : [
              {
                role: 'user',
                content: `Need TPO Staff assistance from ${ROLE_LABELS[currentRole]}.`,
              },
            ];

      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          createdBy:
            currentRole === 'TEACHER'
              ? `Faculty Coordinator (${selectedBranch})`
              : currentRole === 'STUDENT'
                ? 'Aarav Sharma (2023BCSE001)'
                : ROLE_LABELS[currentRole],
          createdByRole: currentRole,
          chatHistory: historyToSend,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      showToast(
        `Ticket ${data.ticket.id} escalated with AI summary to TPO Staff queue!`,
        'success'
      );
      triggerRefresh();
    } catch {
      showToast('Failed to escalate ticket', 'error');
    } finally {
      setEscalating(false);
    }
  };

  const handleStudentQuickAction = (action: 'upload' | 'consent' | 'report') => {
    if (currentRole !== 'STUDENT') setCurrentRole('STUDENT');
    if (action === 'upload') {
      setStudentTab('scanner');
      showToast('Opened AI Forensic X-Ray Scanner', 'info');
    } else if (action === 'consent') {
      setStudentTab('consent');
      showToast('Opened Granular HR Consent Vault', 'info');
    } else {
      setReportFakeOpen(true);
    }
  };

  return (
    <>
      {/* Animated 3D Floating Orb Button (bottom-right) */}
      {!chatOpen && (
        <button
          onClick={() => setChatOpen(true)}
          aria-label="Open Tri-Mode AI Helpdesk"
          className="fixed bottom-6 right-6 z-50 group cursor-pointer"
        >
          <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 via-teal-500 to-emerald-500 flex items-center justify-center shadow-2xl pulse-glow group-hover:scale-110 transition-transform">
            <span className="absolute -inset-1.5 rounded-full border border-cyan-400/50 animate-orbit pointer-events-none" />
            <Bot className="w-7 h-7 text-white" />
          </div>
          <span className="absolute -top-2 -left-16 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900/90 text-cyan-300 border border-cyan-500/40 shadow">
            Gemma 4 AI
          </span>
        </button>
      )}

      {/* Glassmorphic Helpdesk Drawer */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className={`fixed z-50 backdrop-blur-2xl rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
              isDarkMode
                ? 'bg-[#0b1222]/96 border-cyan-500/40'
                : 'bg-white/96 border-slate-300'
            } ${
              expanded
                ? 'inset-4 sm:inset-8'
                : 'bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] h-[580px] max-h-[85vh]'
            }`}
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-500/20 flex items-center justify-between gap-2 bg-gradient-to-r from-cyan-600/20 to-emerald-600/20">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                      OfferTrust AI Helpdesk
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        modelStatus.fallback
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          modelStatus.fallback ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
                        }`}
                      />
                      {modelStatus.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-cyan-400 font-semibold">
                    {ROLE_LABELS[currentRole]} • English / Hinglish
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setExpanded((e) => !e)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-secondary)] cursor-pointer"
                  aria-label="Toggle fullscreen chat"
                >
                  {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => setChatOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-secondary)] cursor-pointer"
                  aria-label="Close AI Helpdesk"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inline Quick Action Pills (Student Mode) */}
            {currentRole === 'STUDENT' && (
              <div className="px-3 py-2 border-b border-slate-500/15 flex items-center gap-1.5 overflow-x-auto">
                <button
                  onClick={() => handleStudentQuickAction('upload')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500/25 shrink-0 cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  [Upload Offer]
                </button>
                <button
                  onClick={() => handleStudentQuickAction('consent')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 shrink-0 cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  [Manage Consent]
                </button>
                <button
                  onClick={() => handleStudentQuickAction('report')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-red-500/15 text-red-400 hover:bg-red-500/25 shrink-0 cursor-pointer"
                >
                  <Flag className="w-3 h-3" />
                  [Report Fake]
                </button>
              </div>
            )}

            {/* Chat Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-900/50 border border-cyan-500/20 text-xs text-[var(--text-primary)] leading-relaxed">
                    <p className="font-bold text-cyan-400 flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Tri-Mode Campus Copilot ({ROLE_LABELS[currentRole]})
                    </p>
                    Ask me anything in <strong>English or Hinglish</strong>! I read live authorized data for your active role.
                  </div>

                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Quick Starters for {ROLE_LABELS[currentRole]}:
                  </p>
                  <div className="flex flex-col gap-2">
                    {STARTER_CHIPS[currentRole].map((chip) => (
                      <button
                        key={chip}
                        onClick={() => sendMessage(chip)}
                        className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition cursor-pointer ${
                          isDarkMode
                            ? 'bg-slate-900/60 border-cyan-500/25 hover:border-cyan-400 text-slate-200'
                            : 'bg-white border-slate-300 hover:border-cyan-500 text-slate-800'
                        }`}
                      >
                        <span>{chip}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white'
                        : isDarkMode
                          ? 'bg-slate-900/80 border border-slate-700/60 text-slate-100'
                          : 'bg-slate-100 border border-slate-200 text-slate-900'
                    }`}
                  >
                    {renderFormattedText(m.content)}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="px-4 py-2.5 rounded-2xl bg-slate-900/70 border border-cyan-500/30 text-xs text-cyan-400 animate-pulse">
                    Gemma 4 is thinking...
                  </div>
                </div>
              )}
            </div>

            {/* Escalate + Input Bar */}
            <div className="p-3 border-t border-slate-500/20 space-y-2">
              {(currentRole === 'STUDENT' || currentRole === 'TEACHER') && (
                <button
                  disabled={escalating}
                  onClick={handleEscalate}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500/15 border border-amber-500/40 text-amber-400 hover:bg-amber-500/25 cursor-pointer disabled:opacity-50"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  {escalating ? 'Escalating with AI Summary...' : 'Escalate to TPO Staff'}
                </button>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask in English or Hinglish..."
                  className={`flex-1 rounded-xl px-3 py-2 text-xs sm:text-sm border outline-none ${
                    isDarkMode
                      ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 text-white cursor-pointer disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
