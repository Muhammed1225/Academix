import { useT, tr, trParts } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import ConnectionRequestModal from '../components/ConnectionRequestModal';
import AchievementSection from '../components/AchievementSection';
import EducationSection from '../components/EducationSection';
import ExperienceSection from '../components/ExperienceSection';
import PostCard from '../components/PostCard';
import { SocialNetworksProfileControl } from '../components/SocialNetworks';
import VolunteeringSection from '../components/VolunteeringSection';
import { Avatar, Icon, Tag, VerificationBadge } from '../components/ui';
import { getPublicPerson, searchPeople, type PeoplePerson } from '../peopleService';
import { fetchFeed } from '../contentService';
import { sendConnectionRequest } from '../connectionService';
import { useMentorDirectory } from '../catalogStore';
import { errorMessage } from '../api';
import type { Person, Post } from '../data/types';

function toPerson(entry: PeoplePerson): Person {
  const subtitle = entry.role === 'faculty'
    ? [entry.title, entry.department, entry.universityShortName].filter(Boolean).join(' · ')
    : [entry.major, entry.universityShortName].filter(Boolean).join(' · ');
  return {
    id: entry.id,
    name: entry.name,
    subtitle: subtitle || (entry.role === 'prospective' ? tr('Prospective student') : tr('Academix community member')),
    verification: entry.verified ? (entry.role === 'faculty' ? 'gold' : 'edu') : entry.role === 'prospective' ? 'prospective' : 'unverified',
    ...(entry.avatar ? { avatar: entry.avatar } : {}),
    ...(entry.profileFrame ? { profileFrame: entry.profileFrame } : {}),
    interests: entry.interests ?? [],
    ...(entry.biography ? { about: entry.biography } : {}),
    ...(entry.location ? { location: entry.location } : {}),
    ...(entry.university ? { education: [entry.university, entry.major].filter(Boolean).join(' • ') } : {}),
    ...(entry.socialNetworks ? { socialNetworks: entry.socialNetworks } : {}),
  };
}
import { useApp } from '../store';

export default function PersonProfilePage() {
  const t = useT();
  const { personId = '' } = useParams();
  const navigate = useNavigate();
  const showToast = useApp((s) => s.showToast);
  const openMiniChatForPerson = useApp((s) => s.openMiniChatForPerson);
  const currentUser = useApp((s) => s.user);
  const [directoryPerson, setDirectoryPerson] = useState<PeoplePerson | null>(null);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [authoredPosts, setAuthoredPosts] = useState<Post[]>([]);
  const [recommendations, setRecommendations] = useState<{ person: Person; sharedInterests: string[] }[]>([]);
  const mentorDirectory = useMentorDirectory();
  const mentorProfile = mentorDirectory.find((mentor) => mentor.userId === personId);
  const person = useMemo(() => (directoryPerson ? toPerson(directoryPerson) : undefined), [directoryPerson]);
  const [directoryError, setDirectoryError] = useState('');
  const [connectionRequested, setConnectionRequested] = useState(false);
  const [connectionDialogOpen, setConnectionDialogOpen] = useState(false);
  const [requestedProfiles, setRequestedProfiles] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    setDirectoryLoading(true);
    setDirectoryError('');
    void getPublicPerson(personId, currentUser?.id ?? '', controller.signal)
      .then((result) => {
        setDirectoryPerson(result);
        setConnectionRequested(result?.connectionStatus === 'pending-sent' || result?.connectionStatus === 'connected');
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setDirectoryError(error instanceof Error ? error.message : tr('Unable to load this profile.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setDirectoryLoading(false);
      });
    fetchFeed({ authorId: personId }).then((page) => { if (!controller.signal.aborted) setAuthoredPosts(page.items); }).catch(() => undefined);
    return () => controller.abort();
  }, [personId, currentUser?.id]);

  useEffect(() => {
    if (!directoryPerson?.interests?.length) {
      setRecommendations([]);
      return;
    }
    const controller = new AbortController();
    searchPeople({
      roles: [], universities: [], majors: [], years: [], levels: [], interests: directoryPerson.interests.slice(0, 30),
      query: '', sort: 'best-match', location: '', graduationYears: [], intakeYears: [], languages: [],
      openToMessages: false, openToMentoring: false, verifiedOnly: false,
    }, currentUser?.id ?? '', controller.signal)
      .then((result) => setRecommendations(result.items
        .filter((item) => item.id !== directoryPerson.id)
        .slice(0, 3)
        .map((item) => ({
          person: toPerson(item),
          sharedInterests: (item.interests ?? []).filter((interest) => directoryPerson.interests?.includes(interest)),
        }))))
      .catch(() => undefined);
    return () => controller.abort();
  }, [directoryPerson, currentUser?.id]);

  const connect = (id: string, name: string, onSent: () => void) => {
    if (!currentUser) {
      useApp.getState().setAuthOpen(true);
      return;
    }
    sendConnectionRequest(id, '')
      .then(() => {
        onSent();
        showToast(tr('Connection request sent to {p0}', { p0: name }), 'person_add');
      })
      .catch((reason) => showToast(errorMessage(reason, tr('Unable to send the connection request.')), 'error'));
  };

  if (!person) {
    if (directoryLoading) {
      return <div role="status" className="card mx-auto max-w-xl p-8 text-center text-on-surface-variant">{t('profile.loadingProfile', 'Loading profile…')}</div>;
    }
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-outline-variant/50 bg-white p-8 text-center">
        <Icon name="person_off" className="!text-5xl text-outline-variant" />
        <h1 className="mt-3 font-headline text-2xl font-semibold text-primary">{t('profile.profileNotFound', 'Profile not found')}</h1>
        <p className="mt-2 text-sm text-on-surface-variant">{directoryError || tr('We could not find this profile. It may have been removed or is no longer available.')}</p>
        <Link to="/" className="btn-primary mt-5">{t('profile.returnToFeed', 'Return to feed')}</Link>
      </div>
    );
  }
  if (mentorProfile) return <Navigate to={`/mentors/${mentorProfile.id}`} replace />;

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
      <div className="space-y-5">
        <section className="card overflow-hidden">
          <div className="relative h-36 overflow-hidden bg-gradient-to-br from-primary-container via-secondary to-[#86c7ce] sm:h-48">
            <div className="absolute -right-8 -top-20 h-64 w-64 rounded-full border-[28px] border-white/10" />
            <div className="absolute right-24 top-10 h-32 w-32 rounded-full bg-white/10 blur-sm" />
            <div className="absolute bottom-0 left-0 h-12 w-full bg-gradient-to-t from-primary/20 to-transparent" />
          </div>
          <div className="px-5 pb-5 sm:px-8 sm:pb-7">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-4 sm:-mt-14">
              <Avatar
                src={person.avatar}
                name={person.name}
                size={112}
                profileFrame={person.profileFrame}
                rounded="rounded-2xl ring-4 ring-white shadow-float"
              />
              <div className="flex w-full gap-2 sm:w-auto">
                <button
                  type="button"
                  disabled={connectionRequested}
                  onClick={() => setConnectionDialogOpen(true)}
                  className={connectionRequested ? 'btn-outline flex-1 sm:flex-none' : 'btn-primary flex-1 sm:flex-none'}
                >
                  <Icon name={connectionRequested ? 'check' : 'person_add'} />
                  {connectionRequested ? tr('Pending') : tr('Connect')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const conversationId = openMiniChatForPerson(person);
                    if (conversationId) navigate(`/inbox/${conversationId}`);
                  }}
                  className="btn-outline flex-1 sm:flex-none"
                >
                  <Icon name="mail" /> {tr('Messages')}
                </button>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-2xl font-semibold text-primary sm:text-3xl">{person.name}</h1>
              </div>
              <p className="mt-1 text-sm text-on-surface-variant sm:text-base">{trParts(person.subtitle)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="location_on" className="!text-[17px]" />
                  {person.location ?? tr('Academic network')}
                </span>
                <span className="hidden text-outline-variant sm:inline">•</span>
                <span>{person.education ? trParts(person.education) : tr('Academix community member')}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <VerificationBadge verification={person.verification} label={person.badge} />
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2 border-t border-outline-variant/50 pt-4 text-sm text-on-surface-variant">
              <Icon name="dynamic_feed" className="text-secondary" />
              <span><strong className="text-primary">{authoredPosts.length}</strong> {authoredPosts.length === 1 ? tr('public post') : tr('public posts')}</span>
            </div>
          </div>
        </section>

        {(person.about || person.socialNetworks) && (
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-xl font-semibold text-primary">{t('profile.about', 'About')}</h2>
              <SocialNetworksProfileControl values={person.socialNetworks} />
            </div>
            {person.about && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-on-surface-variant">{person.about}</p>}
          </section>
        )}

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
            <div>
              <h2 className="font-headline text-xl font-semibold text-primary">{t('profile.activity', 'Activity')}</h2>
              <p className="mt-1 text-sm text-on-surface-variant">{t('profile.postsSharedWithTheAcademix', 'Posts shared with the Academix community')}</p>
            </div>
            <Tag tone="blue">{authoredPosts.length} {authoredPosts.length === 1 ? 'post' : 'posts'}</Tag>
          </div>
          <div className="mt-4 space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
            {authoredPosts.length > 0 ? authoredPosts.map((post) => <PostCard key={post.id} post={post} interactive={false} />) : (
              <div className="rounded-xl bg-surface-container-low p-6 text-center">
                <Icon name="edit_note" className="text-secondary" />
                <p className="mt-2 text-sm text-on-surface-variant">{t('profile.noPublicPostsYet', 'No public posts yet.')}</p>
              </div>
            )}
          </div>
        </section>
        <ExperienceSection ownerId={person.id} canEdit={currentUser?.id === person.id} />
        <EducationSection ownerId={person.id} canEdit={currentUser?.id === person.id} />
        <AchievementSection ownerId={person.id} canEdit={currentUser?.id === person.id} />
        <VolunteeringSection ownerId={person.id} canEdit={currentUser?.id === person.id} />
      </div>

      <aside className="space-y-5">
        <section className="card p-5 sm:p-6">
          <h2 className="font-headline text-lg font-semibold text-primary">{t('profile.peopleYouMayBeInterested', 'People you may be interested in')}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">{t('profile.suggestedBasedOnSharedAcademic', 'Suggested based on shared academic interests')}</p>
          <div className="mt-4 divide-y divide-outline-variant/50">
            {recommendations.length ? recommendations.map(({ person: recommended, sharedInterests }) => {
              const requestSent = requestedProfiles.includes(recommended.id);
              return (
                <div key={recommended.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <Link to={`/people/${recommended.id}`} aria-label={tr("View {p0}'s profile", { p0: recommended.name })}>
                      <Avatar src={recommended.avatar} name={recommended.name} size={44} rounded="rounded-full" profileFrame={recommended.profileFrame} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/people/${recommended.id}`} className="font-semibold text-primary hover:text-secondary hover:underline">
                        {recommended.name}
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-on-surface-variant">{trParts(recommended.subtitle)}</p>
                      <p className="mt-1 text-xs font-medium text-secondary">
                        {tr('Shares {p0}', { p0: sharedInterests.map((interest) => tr(interest)).join(', ') })}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={requestSent}
                    onClick={() => {
                      connect(recommended.id, recommended.name, () => setRequestedProfiles((current) => [...current, recommended.id]));
                    }}
                    className="mt-3 inline-flex items-center gap-1 rounded-full border border-secondary px-3 py-1 text-xs font-semibold text-secondary transition hover:bg-secondary-fixed disabled:cursor-default disabled:opacity-70"
                  >
                    <Icon name={requestSent ? 'check' : 'person_add'} className="!text-[15px]" />
                    {requestSent ? tr('Request sent') : tr('Connect')}
                  </button>
                </div>
              );
            }) : (
              <p className="py-4 text-sm text-on-surface-variant">
                {tr('Add interests to this profile to see people with shared academic interests.')}
              </p>
            )}
          </div>
        </section>
        {person.interests && person.interests.length > 0 && (
          <section className="card p-5 sm:p-6">
            <h2 className="font-headline text-lg font-semibold text-primary">{t('profile.interests', 'Interests')}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{t('profile.topicsThisMemberIsExploring', 'Topics this member is exploring')}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {person.interests.map((interest) => (
                <Tag key={interest} tone="blue">{tr(interest)}</Tag>
              ))}
            </div>
          </section>
        )}
        <section className="card p-5 sm:p-6">
          <h2 className="font-headline text-lg font-semibold text-primary">{t('profile.profileDetails', 'Profile details')}</h2>
          <dl className="mt-4 space-y-4">
            <div className="flex gap-3">
              <Icon name="school" className="text-secondary" />
              <div>
                <dt className="text-xs text-on-surface-variant">{t('profile.education', 'Education')}</dt>
                <dd className="mt-0.5 text-sm font-medium text-primary">{person.education ? trParts(person.education) : tr('Not specified')}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Icon name="verified_user" className="text-secondary" />
              <div>
                <dt className="text-xs text-on-surface-variant">{t('profile.accountStatus', 'Account status')}</dt>
                <dd className="mt-0.5 text-sm font-medium text-primary">{person.badge ?? tr('Academix member')}</dd>
              </div>
            </div>
          </dl>
        </section>
        <p className="px-2 text-xs leading-relaxed text-on-surface-variant">
          {tr('Academix profiles help students and educators find people with shared academic interests.')}
        </p>
      </aside>
      <ConnectionRequestModal
        personId={person.id}
        personName={person.name}
        open={connectionDialogOpen}
        onClose={() => setConnectionDialogOpen(false)}
        onSent={() => {
          setConnectionDialogOpen(false);
          setConnectionRequested(true);
        }}
      />
    </div>
  );
}
