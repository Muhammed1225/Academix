import { tr } from '../i18n';
import { useEffect, useState } from 'react';

import { api, errorMessage } from '../api';

import { BRAND } from '../data/brand';
import { useApp } from '../store';
import { Icon, Modal, Tag, cx } from './ui';

interface Availability {
  days: { date: string; freeSlots: string[] }[];
  topics: string[];
}

export function BookingPanel({ mentorId, mentorName, onDone }: { mentorId: string; mentorName: string; onDone?: () => void }) {
  const showToast = useApp((s) => s.showToast);
  const signedIn = useApp((s) => s.signedIn);
  const setAuthOpen = useApp((s) => s.setAuthOpen);
  const [video, setVideo] = useState(true);
  const [date, setDate] = useState(0);
  const [slot, setSlot] = useState<number | null>(null);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api<Availability>(`/api/mentors/${encodeURIComponent(mentorId)}/availability`)
      .then((result) => {
        if (!active) return;
        setAvailability(result);
        setTopic(result.topics[0] ?? '');
      })
      .catch(() => { if (active) setAvailability({ days: [], topics: [] }); });
    return () => { active = false; };
  }, [mentorId]);

  const dates = (availability?.days ?? []).slice(0, 4);
  const slots = dates[date]?.freeSlots ?? [];
  const topics = availability?.topics ?? [];
  const dayLabel = (value: string) => {
    const parsed = new Date(`${value}T12:00:00`);
    return [parsed.toLocaleDateString(undefined, { weekday: 'short' }), String(parsed.getDate())] as const;
  };

  const confirm = async () => {
    if (slot === null || !dates[date]) return;
    if (!signedIn) {
      setAuthOpen(true);
      return;
    }
    setBusy(true);
    try {
      await api(`/api/mentors/${encodeURIComponent(mentorId)}/sessions`, {
        method: 'POST',
        body: { type: video ? 'video_call' : 'async_essay_review', date: dates[date].date, slot: slots[slot], topic },
      });
      const [day, num] = dayLabel(dates[date].date);
      showToast(tr('Session confirmed: {p0} {p1}, {p2} with {p3}', { p0: day, p1: num, p2: slots[slot].split(' - ')[0], p3: mentorName }));
      setSlot(null);
      onDone?.();
    } catch (reason) {
      showToast(errorMessage(reason, tr('Unable to book this session.')), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-headline text-lg font-semibold text-primary">{tr('Schedule Mentorship')}</h3>
        <Tag tone="green">{tr('Free Peer Session')}</Tag>
      </div>
      <p className="mt-0.5 text-sm text-on-surface-variant">{tr('with {p0}', { p0: mentorName })}</p>

      <p className="eyebrow mt-5">{tr('Format')}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {[
          [true, '1:1 Video Call (30m)', 'videocam'],
          [false, 'Async Essay Review', 'description'],
        ].map(([value, label, icon]) => (
          <button
            key={String(value)}
            type="button"
            onClick={() => setVideo(value as boolean)}
            className={cx(
              'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 text-xs font-semibold',
              video === value ? 'border-secondary bg-secondary-fixed text-secondary' : 'border-outline-variant text-on-surface-variant',
            )}
          >
            <Icon name={icon as string} className="!text-[18px]" />
            {tr(label as string)}
          </button>
        ))}
      </div>

      <p className="eyebrow mt-5">{tr('Select Date')}</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {dates.map((entry, i) => {
          const [day, num] = dayLabel(entry.date);
          return (
          <button
            key={entry.date}
            type="button"
            onClick={() => { setDate(i); setSlot(null); }}
            className={cx('rounded-lg py-2 text-center', date === i ? 'bg-secondary text-white' : 'bg-surface-container-low text-primary hover:bg-surface-container')}
          >
            <div className={cx('text-xs font-semibold', date === i ? 'text-white/75' : 'text-on-surface-variant')}>{day}</div>
            <div className="text-lg font-bold">{num}</div>
          </button>
          );
        })}
      </div>

      <p className="eyebrow mt-5">{tr('Available Slots (Baku time)')}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {slots.map((s, i) => (
          <button
            key={s}
            type="button"
            onClick={() => setSlot(i)}
            className={cx('rounded-lg py-2.5 text-xs font-semibold', slot === i ? 'bg-secondary text-white' : 'bg-surface-container-low hover:bg-surface-container')}
          >
            {s}
          </button>
        ))}
      </div>

      <label className="eyebrow mt-5 block">
        {tr('Primary Discussion Topic')}
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="input mt-2 normal-case tracking-normal text-on-surface">
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>

      {availability && !slots.length && <p className="mt-2 text-xs text-on-surface-variant">{tr('No free slots on this day.')}</p>}
      <button type="button" onClick={() => void confirm()} disabled={slot === null || busy} className="btn-primary mt-5 w-full !h-11">
        <Icon name="verified" />
        {slot === null ? tr('Pick a time slot') : tr('Confirm Mentorship Session')}
      </button>
      <p className="mt-2 text-center text-xs text-on-surface-variant">{tr('Protected by {p0} Academic Honor Protocol', { p0: BRAND })}</p>
    </div>
  );
}

export default function BookingModal({ mentorId, mentorName, open, onClose }: { mentorId: string; mentorName: string; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} label={tr('Book a session with {p0}', { p0: mentorName })} width="max-w-md">
      <div className="relative p-6 pt-12">
        <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-surface-container-low" aria-label={tr('Close')}>
          <Icon name="close" />
        </button>
        {open && <BookingPanel mentorId={mentorId} mentorName={mentorName} onDone={onClose} />}
      </div>
    </Modal>
  );
}
