import { useT, tr } from '../i18n';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { useColleges } from '../catalogStore';
import type { Post } from '../data/types';
import { displayName } from '../data/userIdentity';
import { useApp } from '../store';
import RichText from './RichText';
import { Avatar, Icon, VerificationBadge, cx } from './ui';
import UserAvatar from './UserAvatar';
import { canUseProfileFrames } from '../data/profileFrames';
import { canAnswerQuestion } from '../data/postTypes';
import { universityNameForId } from '../data/educationOptions';

export default function PostCard({ post, interactive = true }: { post: Post; interactive?: boolean }) {
  const t = useT();
  const vote = useApp((s) => s.vote);
  const toggleBookmark = useApp((s) => s.toggleBookmark);
  const addComment = useApp((s) => s.addComment);
  const showToast = useApp((s) => s.showToast);
  const user = useApp((s) => s.user);
  const parentPost = useApp((s) => post.parentPostId ? s.posts.find((item) => item.id === post.parentPostId) : undefined);
  const [threadOpen, setThreadOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const colleges = useColleges();
  const university = colleges.find((college) => college.id === post.universityId);

  const latest = post.comments[post.comments.length - 1];
  const visibleComments = threadOpen ? post.comments : latest ? [latest] : [];
  const profileHref = post.author.id === user?.id
    ? '/profile'
    : post.authorIsMentor ? `/mentors/${post.author.id}` : `/people/${post.author.id}`;

  const submitComment = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addComment(post.id, draft.trim());
    setDraft('');
    setThreadOpen(true);
  };

  const authorHeader = (
    <div className="flex items-center gap-3">
      <UserAvatar
        src={post.author.avatar}
        name={post.author.name}
        size={44}
        profileHref={profileHref}
        subtitle={post.author.subtitle}
        profileSubtitle={post.author.subtitle}
        verification={post.author.verification}
        badge={post.author.badge}
        profileFrame={post.author.profileFrame}
        messagePerson={post.author.id === user?.id ? undefined : {
          id: post.author.id,
          name: post.author.name,
          subtitle: post.author.subtitle || tr('Academix community member'),
          ...(post.author.avatar ? { avatar: post.author.avatar } : {}),
        }}
        showName
        nameClassName="text-sm"
        subtitleClassName="text-xs"
        className="min-w-0 flex-1"
        trailing={<VerificationBadge verification={post.author.verification} label={post.author.badge} />}
      />
      <span className="shrink-0 text-xs text-on-surface-variant">{post.timeAgo}</span>
    </div>
  );

  return (
    <article id={`post-${post.id}`} className="card overflow-hidden">
      <div className="px-5 pt-5">
        {post.partnershipCompetition && (
          <div className="mb-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-secondary-fixed px-3 py-1.5 text-xs font-semibold text-on-secondary-fixed">
            <Icon name="groups" className="!text-[16px]" />
            <span>{tr('Competition partnership')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr(post.partnershipCompetition)}</span>
          </div>
        )}
        {authorHeader}
        {post.title && <h3 className="mt-4 font-headline text-xl font-semibold leading-snug text-primary">{post.title}</h3>}
        {university && (
          <Link to={`/colleges/${university.id}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-secondary-fixed px-3 py-1 text-xs font-semibold text-on-secondary-fixed hover:underline">
            <Icon name="account_balance" className="!text-[15px]" />
            {tr('About {p0}', { p0: tr(university.name) })}
          </Link>
        )}
        {!university && post.universityId && (
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-secondary-fixed px-3 py-1 text-xs font-semibold text-on-secondary-fixed">
            <Icon name="account_balance" className="!text-[15px]" />
            {tr(universityNameForId(post.universityId) ?? post.universityId)}
          </span>
        )}
        {post.postType === 'answer' && post.parentPostId && (
          <p className="mt-2 text-sm text-on-surface-variant">
            {tr('In response to')}{' '}
            <Link to={`/#post-${encodeURIComponent(post.parentPostId)}`} className="font-semibold text-secondary hover:underline">
              {parentPost?.title ?? tr('a campus question')}
            </Link>
          </p>
        )}
        <RichText text={post.body} className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-on-surface-variant" />

        {post.image && (
          <img
            src={post.image.src}
            alt={post.image.fileName}
            loading="lazy"
            className="mt-4 max-h-[32rem] w-full rounded-lg bg-surface-container-low object-contain"
          />
        )}

        {post.video && (
          <video
            src={post.video.src}
            controls
            preload="metadata"
            aria-label={post.video.fileName}
            className="mt-4 max-h-[32rem] w-full rounded-lg bg-surface-container-low"
          />
        )}

        {post.attachment && (
          <button
            type="button"
            onClick={() => showToast(tr('Opening {p0}', { p0: post.attachment!.fileName }), 'description')}
            className="mt-4 flex w-full items-center gap-3 rounded-lg bg-surface-container-low px-3 py-3 text-left hover:bg-surface-container"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
              <Icon name="description" className="text-primary" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{post.attachment.fileName}</span>
              <span className="block text-xs text-on-surface-variant">{post.attachment.meta}</span>
            </span>
            <span className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-secondary">{t('post.view', 'View')}</span>
          </button>
        )}
      </div>

      <div className="mx-5 mt-4 flex items-center gap-1 border-t border-outline-variant/50 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!interactive}
            onClick={() => vote(post.id, 1)}
            className={cx('btn-ghost !h-9 !gap-1.5 !px-2.5', post.myVote === 1 && '!bg-secondary-fixed !text-secondary')}
            aria-label={tr('Like post ({p0})', { p0: post.likes })}
            aria-pressed={post.myVote === 1}
          >
            <Icon name="thumb_up" fill={post.myVote === 1} />
            <span>{t('post.like', 'Like')}</span>
            <span className="tabular-nums">{post.likes}</span>
          </button>
          <button
            type="button"
            disabled={!interactive}
            onClick={() => vote(post.id, -1)}
            className={cx('btn-ghost !h-9 !gap-1.5 !px-2.5', post.myVote === -1 && '!bg-error-container !text-error')}
            aria-label={tr('Dislike post ({p0})', { p0: post.dislikes })}
            aria-pressed={post.myVote === -1}
          >
            <Icon name="thumb_down" fill={post.myVote === -1} />
            <span>{t('post.dislike', 'Dislike')}</span>
            <span className="tabular-nums">{post.dislikes}</span>
          </button>
        </div>
        <button type="button" disabled={!interactive} onClick={() => setThreadOpen((v) => !v)} className="btn-ghost !h-9 !px-3">
          <Icon name="mode_comment" />
          {tr('{p0} Comments', { p0: post.commentCount })}
        </button>
        {interactive && canAnswerQuestion(user, post, colleges) && (
          <Link to={`/compose?intent=answer&replyTo=${encodeURIComponent(post.id)}`} className="btn-ghost !h-9 !px-3">
            <Icon name="reply" /> {tr('Answer question')}
          </Link>
        )}
        <button
          type="button"
          disabled={!interactive}
          onClick={() => {
            toggleBookmark(post.id);
            showToast(post.bookmarked ? tr('Removed from saved') : tr('Saved to your library'), 'bookmark');
          }}
          className={cx('btn-ghost !h-9 !px-2.5', post.bookmarked && '!text-secondary')}
          aria-label={tr('Bookmark')}
        >
          <Icon name={post.bookmarked ? 'bookmark' : 'bookmark_border'} fill={post.bookmarked} />
        </button>
        <div className="flex-1" />
        <button type="button" onClick={() => showToast(tr('Link copied to clipboard'), 'link')} className="btn-ghost !h-9 !px-3">
          <Icon name="share" /> <span className="hidden sm:inline">{t('post.share', 'Share')}</span>
        </button>
      </div>

      {interactive && (visibleComments.length > 0 || threadOpen) && (
        <div className="space-y-4 bg-surface-container-low/60 px-5 py-4">
          {visibleComments.map((c, i) => (
            <div key={i} className="flex gap-3">
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex flex-wrap items-center gap-x-1">
                  <UserAvatar
                    src={c.author.avatar}
                    name={c.author.name}
                    size={32}
                    profileHref={c.author.id === user?.id ? '/profile' : `/people/${c.author.id}`}
                    subtitle={c.author.subtitle}
                    verification={c.author.verification}
                    badge={c.author.badge}
                    profileFrame={c.author.profileFrame}
                    messagePerson={c.author.id === user?.id ? undefined : {
                      id: c.author.id,
                      name: c.author.name,
                      subtitle: c.author.subtitle || tr('Academix community member'),
                      ...(c.author.avatar ? { avatar: c.author.avatar } : {}),
                    }}
                    showName
                    nameClassName="text-sm text-on-surface hover:text-secondary hover:underline"
                    className="shrink-0"
                  />
                  <span className="text-xs text-on-surface-variant">
                    ({c.author.verification === 'edu' ? tr('Verified CMU Scholar') : tr('Prospective Scholar')}) • {c.timeAgo}
                  </span>
                </div>
                <p className="mt-0.5 text-on-surface">{c.text}</p>
              </div>
            </div>
          ))}
          {!threadOpen && post.commentCount > 1 && (
            <button type="button" onClick={() => setThreadOpen(true)} className="text-xs font-semibold text-secondary hover:underline">
              {tr('View all comments ({p0})', { p0: post.commentCount })}
            </button>
          )}
          {threadOpen && (
            <form onSubmit={submitComment} className="flex items-center gap-2">
              <Avatar src={user?.photo || undefined} name={displayName(user?.name, user?.email)} size={32} rounded="rounded-lg" profileFrame={canUseProfileFrames(user) ? user?.profileFrame : undefined} />
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={tr('Add a verified response...')} className="input !bg-white" />
              <button type="submit" className="btn-primary !h-9">
                {tr('Post')}
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}
