import { Link } from 'react-router-dom';

import { tr } from '../i18n';
import { useApp } from '../store';
import { BrandMark, Icon, Modal } from './ui';

/** Shown when a signed-out visitor tries something that needs an account (like, comment, save, message…). */
export default function SignInPrompt() {
  const open = useApp((s) => s.authOpen && !s.user);
  const setOpen = useApp((s) => s.setAuthOpen);
  const close = () => setOpen(false);

  return (
    <Modal open={open} onClose={close} width="max-w-md" label={tr('Join Academix to continue')}>
      <div className="relative p-6 text-center sm:p-8">
        <button type="button" onClick={close} className="btn-ghost absolute right-3 top-3 !h-9 !w-9 !p-0" aria-label={tr('Close')}>
          <Icon name="close" />
        </button>
        <div className="mx-auto mb-4 flex justify-center">
          <BrandMark />
        </div>
        <h2 className="font-headline text-2xl font-bold text-primary">{tr('Join Academix to continue')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          {tr('Create a free account to like and comment on posts, save them and message students and mentors.')}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Link to="/auth?mode=create" onClick={close} className="btn-primary !h-11 w-full justify-center">
            {tr('Create account')}
          </Link>
          <Link to="/auth?mode=login" onClick={close} className="btn-outline !h-11 w-full justify-center">
            {tr('Sign in')}
          </Link>
          <button type="button" onClick={close} className="btn-ghost !h-10 w-full justify-center text-on-surface-variant">
            {tr('Not now')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
