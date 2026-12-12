import { tr } from '../i18n';
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';

import { BRAND } from '../data/brand';
import { api, errorMessage } from '../api';
import { Icon, cx } from './ui';

export type AdvisorMode = 'collegeMatch' | 'majorAdvisor';

interface AdvisorSource {
  type: string;
  title: string;
  url: string;
}

interface AdvisorReply {
  answer: string;
  suggestedPrompts?: string[];
  sources?: AdvisorSource[];
  /** True when a language model wrote the answer; built-in answers are translation keys. */
  generated?: boolean;
}

interface ChatMessage {
  text: string;
  fromUser: boolean;
  /** Greeting shown before the chat starts; not sent back as history. */
  intro?: boolean;
  generated?: boolean;
  sources?: AdvisorSource[];
}

/** How many earlier messages go back to the advisor, so follow-up questions keep their context. */
const HISTORY_LENGTH = 8;

const prompts: Record<AdvisorMode, string[]> = {
  collegeMatch: ['Which universities offer Computer Science?', 'What score do I need for this major?', 'Which mentors can help me choose a university?', 'Are there upcoming events for applicants?'],
  majorAdvisor: ['Compare Computer Science and Artificial Intelligence', 'Which admission group is this major in?', 'What careers does this major lead to?', 'How many seats are allocated?'],
};

const initialMessages: Record<AdvisorMode, ChatMessage[]> = {
  collegeMatch: [
    {
      fromUser: false,
      intro: true,
      text: '👋 Hello! I am the Academix AI advisor. Ask me about universities, majors, admission scores, mentors or events — I answer from Academix data.',
    },
  ],
  majorAdvisor: [
    {
      fromUser: false,
      intro: true,
      text: '👋 Hello! Ask me about a major: admission group, scores, allocated seats, courses or careers. I answer from Academix data.',
    },
  ],
};

const sourceIcons: Record<string, string> = {
  college: 'account_balance',
  major: 'school',
  mentor: 'person',
  event: 'event',
  catalog: 'menu_book',
  plans: 'workspace_premium',
};

/** "B.S. in Computer Science — Baku Higher Oil School": each part has its own translation. */
const sourceTitle = (title: string) => title.split(' — ').map((part) => tr(part)).join(' — ');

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
    const history = messages
      .filter((m) => !m.intro)
      .slice(-HISTORY_LENGTH)
      .map((m) => ({ role: m.fromUser ? 'user' : 'assistant', content: m.generated || m.fromUser ? m.text : tr(m.text) }));
    setMessages((m) => [...m, { text, fromUser: true }]);
    setTyping(true);
    api<AdvisorReply>('/api/advisor/chat', { method: 'POST', body: { mode, message: text, field, history } })
      .then((result) => setMessages((m) => [...m, { text: result.answer, fromUser: false, generated: result.generated, sources: result.sources }]))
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
            {tr('Answers from Academix data')}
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
                'max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                m.fromUser ? 'rounded-br-md bg-secondary text-white' : 'rounded-bl-md bg-surface-container-low text-on-surface',
              )}
            >
              {m.fromUser || m.generated ? m.text : tr(m.text)}
              {!!m.sources?.length && (
                <div className="mt-3 border-t border-outline-variant/50 pt-2">
                  <div className="text-xs font-semibold text-on-surface-variant">{tr('Sources on Academix')}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.sources.map((source) => (
                      <Link
                        key={source.url}
                        to={source.url}
                        className="inline-flex max-w-full items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-secondary hover:underline"
                      >
                        <Icon name={sourceIcons[source.type] ?? 'link'} className="!text-[14px]" />
                        <span className="truncate">{sourceTitle(source.title)}</span>
                      </Link>
                    ))}
                  </div>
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
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder={tr('Ask about admissions, majors, careers...')} className="input" />
        <button type="submit" className="btn-primary !h-10 !w-10 shrink-0 !rounded-full !p-0" aria-label={tr('Send')}>
          <Icon name="send" />
        </button>
      </form>
      <p className="px-5 pb-3 text-[11px] text-outline">{tr('AI answers can contain mistakes. Check important details with the university or DİM.')}</p>
    </div>
  );
}
