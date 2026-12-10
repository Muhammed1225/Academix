import { useEffect, useState } from 'react';

import { errorMessage } from '../api';
import PostCard from '../components/PostCard';
import { Icon } from '../components/ui';
import { useT } from '../i18n';
import { useApp } from '../store';

export default function SavedPostsPage() {
  const t = useT();
  const savedPosts = useApp((state) => state.savedPosts);
  const loadSavedPosts = useApp((state) => state.loadSavedPosts);
  const user = useApp((state) => state.user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    loadSavedPosts()
      .catch((reason: unknown) => {
        if (active) setError(errorMessage(reason, t('savedPosts.loadError', 'Unable to load saved posts.')));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadSavedPosts, retry, t, user?.id]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-headline text-2xl font-bold text-primary">{t('savedPosts.title', 'Saved posts')}</h1>
        <p className="mt-1 text-sm text-on-surface-variant">{t('savedPosts.description', 'Posts you have bookmarked for later.')}</p>
      </header>

      {loading ? (
        <div role="status" className="card p-8 text-center text-sm text-on-surface-variant">{t('savedPosts.loading', 'Loading saved posts…')}</div>
      ) : error ? (
        <div role="alert" className="card p-6 text-center">
          <p className="text-sm text-error">{error}</p>
          <button type="button" onClick={() => setRetry((value) => value + 1)} className="btn-ghost mt-3">{t('savedPosts.tryAgain', 'Try again')}</button>
        </div>
      ) : savedPosts.length ? (
        <section aria-label={t('savedPosts.title', 'Saved posts')} className="space-y-4">
          {savedPosts.map((post) => <PostCard key={post.id} post={post} />)}
        </section>
      ) : (
        <div className="card p-8 text-center">
          <Icon name="bookmark_border" className="text-outline" />
          <p className="mt-2 font-semibold text-primary">{t('savedPosts.emptyTitle', 'No saved posts yet')}</p>
          <p className="mt-1 text-sm text-on-surface-variant">{t('savedPosts.emptyDescription', 'Bookmark posts from your feed to find them here.')}</p>
        </div>
      )}
    </div>
  );
}
