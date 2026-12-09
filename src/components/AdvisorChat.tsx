import { tr, useI18n } from '../i18n';
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';

import { BRAND } from '../data/brand';
import { api, errorMessage } from '../api';
import { Icon, cx } from './ui';

export type AdvisorMode = 'collegeMatch' | 'majorAdvisor';

interface ChatMessage {
  text: string;
  /** Translation key for texts too long to be their own key. */
  key?: string;
  fromUser: boolean;
  highlight?: { title: string; body: string };
}

const prompts: Record<AdvisorMode, string[]> = {
  collegeMatch: ['Reach vs target schools?', 'Is my SAT enough for CMU?', 'Best schools for AI research'],
  majorAdvisor: ['Compare CS vs ECE at CMU', 'Prereq for 15-122?', 'Can I double major in CS and Drama?', 'Job outcomes for international students?'],
};

const initialMessages: Record<AdvisorMode, ChatMessage[]> = {
  collegeMatch: [
    {
      fromUser: false,
      text: '👋 Hello! Based on your 3.92 unweighted GPA and 1540 SAT, you are well-positioned for top-tier CS programs. What tier of research lab access or campus size matters most to you?',
      highlight: {
        title: '1. Carnegie Mellon (Target / Reach)',
        body: 'Exceptional fit for your systems interest. Strong recommendation to highlight low-level architecture projects in supplemental essays.',
      },
    },
  ],
  majorAdvisor: [
    { fromUser: true, text: 'How difficult is 15-213 Computer Systems, and does taking AP CS A help?' },
    {
      fromUser: false,
      key: 'advisor.sample.course213',
      text: '15-213 (Intro to Computer Systems) is considered a rite of passage at CMU SCS! It teaches low-level machine representation, bitwise operations, cache memory, and concurrency in C. While AP CS A gives you solid object-oriented logic in Java, 15-213 focuses heavily on memory pointers and assembly. Students recommend mastering C pointers and the Linux command line beforehand!',
    },
  ],
};

export interface AdvisorHeaderDragHandlers {
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLDivElement>) => void;
  onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => void;
}

interface AdvisorChatProps {
  mode: AdvisorMode;
  onClose?: () => void;
  className?: string;
  headerDragHandlers?: AdvisorHeaderDragHandlers;
}

export default function AdvisorChat({ mode, onClose, className, headerDragHandlers }: AdvisorChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages[mode]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [field, setField] = useState('CS & Systems');
  const listRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  const send = (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || typing) return;
    setInput('');
    setMessages((m) => [...m, { text, fromUser: true }]);
    setTyping(true);
    api<{ answer: string }>('/api/advisor/chat', { method: 'POST', body: { mode, message: text, field } })
      .then((result) => setMessages((m) => [...m, { text: result.answer, fromUser: false }]))
      .catch((reason) => setMessages((m) => [...m, { text: errorMessage(reason, tr('The advisor is unavailable right now. Please try again.')), fromUser: false }]))
      .finally(() => setTyping(false));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };

  const isMatch = mode === 'collegeMatch';

  return (
    <div className={cx('flex min-h-0 flex-col', className)}>
      <div
        {...headerDragHandlers}
        className={cx('flex items-center gap-3 border-b border-outline-variant/50 px-5 py-4', headerDragHandlers && 'cursor-grab touch-none active:cursor-grabbing')}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-fixed text-secondary">
          <Icon name={isMatch ? 'auto_awesome' : 'smart_toy'} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-primary">{isMatch ? tr('{p0} AI Advisor', { p0: BRAND }) : tr('{p0} AI Major Advisor', { p0: BRAND })}</div>
          <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
            <span className="h-2 w-2 animate-pulse rounded-full bg-on-tertiary-container" />
            {isMatch ? tr("Targeting Fall '25 Admissions") : tr('Verified CMU SCS knowledge base')}
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded-full p-1.5 hover:bg-surface-container-low" aria-label={tr('Close advisor')}>
            <Icon name="close" />
          </button>
        )}
      </div>

      {isMatch && (
        <div className="flex gap-2 overflow-x-auto border-b border-outline-variant/40 px-5 py-3">
          <span className="chip bg-primary-container text-white">{tr('GPA 3.92')}</span>
          <span className="chip bg-primary-container text-white">{tr('SAT 1540')}</span>
          {['CS & Systems', 'AI / Machine Learning', 'Electrical Eng', 'Bioengineering'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setField(f)}
              className={cx('chip whitespace-nowrap', field === f ? 'bg-secondary text-white' : 'bg-surface-container-low text-on-surface-variant')}
            >
              {tr(f)}
            </button>
          ))}
        </div>
      )}

      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {messages.map((m, i) => (
          <div key={i} className={cx('flex', m.fromUser ? 'justify-end' : 'justify-start')}>
            <div
              className={cx(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                m.fromUser ? 'rounded-br-md bg-secondary text-white' : 'rounded-bl-md bg-surface-container-low text-on-surface',
              )}
            >
              {m.key ? useI18n.getState().t(m.key, m.text) : tr(m.text)}
              {m.highlight && (
                <div className="mt-3 rounded-lg bg-white p-3">
                  <div className="text-xs font-semibold text-secondary">{tr('⚡ Recommended Strategy Match')}</div>
                  <div className="mt-1 font-semibold text-primary">{tr(m.highlight.title)}</div>
                  <div className="mt-0.5 text-xs text-on-surface-variant">{tr(m.highlight.body)}</div>
                </div>
              )}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-md bg-surface-container-low px-3.5 py-2.5 text-sm italic text-outline">{tr('Thinking…')}</div>
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto px-5 pb-2">
        {prompts[mode].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => send(tr(p))}
            className="chip whitespace-nowrap border border-secondary-fixed bg-white text-secondary hover:bg-surface-container-low"
          >
            {tr(p)}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-outline-variant/50 px-5 py-3">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={tr('Ask about admissions, majors, careers...')} className="input" />
        <button type="submit" className="btn-primary !h-10 !w-10 shrink-0 !rounded-full !p-0" aria-label={tr('Send')}>
          <Icon name="send" />
        </button>
      </form>
    </div>
  );
}
