import { useEffect, useRef, useState } from 'react';

import { useI18n, useT } from '../i18n';
import { Icon, cx } from './ui';

const shortCode = (code: string) => code.split('-')[0].toUpperCase();

/** Header language menu; the choice is kept in localStorage and loads strings from the API. */
export default function LanguageSwitcher({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const t = useT();
  const culture = useI18n((state) => state.culture);
  const cultures = useI18n((state) => state.cultures);
  const setCulture = useI18n((state) => state.setCulture);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  if (cultures.length < 2) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('settings.languages', 'Languages')}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cx(
          'inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2',
          tone === 'dark'
            ? 'text-white hover:bg-white/15 focus-visible:outline-white'
            : 'border border-outline-variant text-primary hover:bg-surface-container-low focus-visible:outline-secondary',
        )}
      >
        <Icon name="translate" className="!text-[20px]" />
        {shortCode(culture)}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-48 overflow-hidden rounded-xl border border-outline-variant/60 bg-white py-1 text-on-surface shadow-float">
          {cultures.map((item) => {
            const active = item.code === culture;
            return (
              <button
                key={item.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setOpen(false);
                  if (!active) void setCulture(item.code);
                }}
                className={cx(
                  'flex w-full items-center justify-between px-4 py-2.5 text-left text-sm',
                  active ? 'bg-secondary-fixed font-semibold text-secondary' : 'hover:bg-surface-container-low',
                )}
              >
                <span>{item.nativeName}</span>
                <span className="text-xs text-on-surface-variant">{shortCode(item.code)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
