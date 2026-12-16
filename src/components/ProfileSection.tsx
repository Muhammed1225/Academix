import type { ReactNode, RefObject } from 'react';

import { Icon } from './ui';

interface ProfileSectionProps {
  title: string;
  emptyText: string;
  addLabel: string;
  onAddClick?: () => void;
  addButtonRef?: RefObject<HTMLButtonElement>;
  showAdd?: boolean;
  children?: ReactNode;
}

export default function ProfileSection({
  title,
  emptyText,
  addLabel,
  onAddClick,
  addButtonRef,
  showAdd = true,
  children,
}: ProfileSectionProps) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-xl font-semibold text-primary">{title}</h2>
        {showAdd && (
          <button
            ref={addButtonRef}
            type="button"
            aria-label={addLabel}
            onClick={onAddClick}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-secondary transition hover:bg-secondary-fixed focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <Icon name="add" className="!text-[22px]" />
          </button>
        )}
      </div>
      {children ?? (
        <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
          <p className="text-sm text-on-surface-variant">{emptyText}</p>
        </div>
      )}
    </section>
  );
}
