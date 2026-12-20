import { create } from 'zustand';

import type { GroupMember, Post, Conversation } from './data/types';
import { displayName } from './data/userIdentity';
import { canUseProfileFrames } from './data/profileFrames';
import { api, errorMessage } from './api';
import { tr, useI18n } from './i18n';
import {
  addComment as addCommentRequest,
  createGroupConversation,
  createPost,
  directConversationId,
  fetchConversation,
  fetchConversations,
  fetchFeed,
  fetchPost,
  markConversationRead,
  openDirectConversation,
  sendMessage,
  toConversation,
  toggleBookmark as toggleBookmarkRequest,
  toPost,
  votePost,
  type PostInput,
} from './contentService';
import type { SocialNetworks } from './components/SocialNetworks';
import { savePdfBlob, savePostAttachmentMetadata } from './attachmentStorage';

interface Toast {
  id: number;
  message: string;
  icon: string;
}

export interface UserProfile {
  name: string;
  photo: string;
  profileFrame?: string;
  biography: string;
  interests: string[];
  socialNetworks?: SocialNetworks;
}

export type ProfileBannerBackground =
  | 'academix'
  | 'deep-blue'
  | 'ocean-teal'
  | 'purple'
  | 'sunset-orange'
  | 'emerald-green'
  | 'rose-pink'
  | 'slate-gray'
  | 'midnight-dark'
  | 'sky-blue'
  | 'indigo'
  | 'lavender'
  | 'coral'
  | 'amber'
  | 'forest-green'
  | 'mint'
  | 'berry'
  | 'copper'
  | `#${string}`;

export interface AuthenticatedUser extends UserProfile {
  id: string;
  email: string;
  role: 'scholar' | 'prospective' | 'faculty' | 'mentor';
  plan?: 'free' | 'starter' | 'plus' | 'pro';
  planStatus?: 'free' | 'incomplete' | 'active' | 'trialing' | 'past_due' | 'canceled';
  bannerBackground?: ProfileBannerBackground;
  bannerImage?: string;
  bannerImagePosition?: string;
  bannerImageZoom?: number;
  location?: string;
  university?: string;
  universityId?: string;
  dreamUniversityId?: string;
  major?: string;
  majorId?: string;
  graduationYear?: number;
  degreeLevel?: 'bachelors' | 'masters' | 'phd' | 'other';
  programmeDurationYears?: number;
  enrollmentYear?: number;
  expectedGraduationYear?: number;
  yearOfStudyOverride?: number;
  discoverable?: boolean;
  showUniversityInSearch?: boolean;
  showYearInSearch?: boolean;
  languages?: string[];
  openToMessages?: boolean;
  openToMentoring?: boolean;
  title?: string;
  department?: string;
  lastActiveAt?: string;
  blockedUserIds?: string[];
  verificationStatus: 'pending' | 'unverified' | 'verified' | 'rejected';
}

interface AppState {
  posts: Post[];
  savedPosts: Post[];
  postsLoaded: boolean;
  conversations: Conversation[];
  mentorQuestions: { question: string; mentorId: string; createdAt: string }[];
  savedColleges: string[];
  signedIn: boolean;
  authChecked: boolean;
  user: AuthenticatedUser | null;
  advisorOpen: boolean;
  authOpen: boolean;
  toast: Toast | null;
  miniChatConversationId: string | null;
  miniChatMinimized: boolean;
  miniChatHidden: boolean;
  messageSoundsEnabled: boolean;

  loadFeed: () => Promise<void>;
  /** Puts one post (from a shared link) at the top of the feed. */
  showPost: (postId: string) => Promise<void>;
  loadSavedPosts: () => Promise<void>;
  loadConversations: () => Promise<void>;
  loadConversation: (conversationId: string) => Promise<void>;
  vote: (postId: string, direction: 1 | -1) => void;
  toggleBookmark: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  publish: (input: { title: string; body: string; forum: string; anonymous: boolean; image?: Post['image']; video?: Post['video']; attachment?: Post['attachment']; poll?: Post['poll']; courseLink?: Post['courseLink']; pdfBlob?: Blob; universityId?: string; partnershipCompetition?: string }
    & Pick<PostInput, 'postType' | 'parentPostId' | 'replyVisibility' | 'draft' | 'scheduledFor'>) => Promise<boolean>;
  createGroup: (input: { name: string; bio: string; picture?: string; members: GroupMember[] }) => string | null;
  saveMentorQuestion: (input: { question: string; mentorId: string }) => Promise<boolean>;

  markRead: (conversationId: string) => void;
  reply: (conversationId: string, text: string) => void;

  toggleSavedCollege: (collegeId: string) => void;
  setSignedIn: (value: boolean) => void;
  setAuthenticatedUser: (user: AuthenticatedUser) => void;
  setAdvisorOpen: (value: boolean) => void;
  setAuthOpen: (value: boolean) => void;
  setMiniChatConversationId: (conversationId: string | null) => void;
  setMiniChatMinimized: (minimized: boolean) => void;
  setMiniChatHidden: (hidden: boolean) => void;
  setMessageSoundsEnabled: (enabled: boolean) => void;
  openMiniChatForPerson: (person: { id: string; name: string; subtitle: string; avatar?: string; profileFrame?: string }) => string;
  showToast: (message: string, icon?: string) => void;
}

const updatePost = (posts: Post[], id: string, change: (p: Post) => Post) =>
  posts.map((p) => (p.id === id ? change(p) : p));

const updateConversation = (conversations: Conversation[], id: string, change: (t: Conversation) => Conversation) =>
  conversations.map((t) => (t.id === id ? change(t) : t));

const t = (key: string, fallback: string) => useI18n.getState().t(key, fallback);

let toastId = 0;

const playMessageNotification = () => {
  const context = new window.AudioContext();
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 720;
  volume.gain.value = 0.035;
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.onended = () => void context.close();
  oscillator.start();
  oscillator.stop(context.currentTime + 0.12);
};

const signedOutState = {
  user: null,
  conversations: [],
  savedPosts: [],
  savedColleges: [],
  mentorQuestions: [],
  miniChatConversationId: null,
  miniChatMinimized: false,
  miniChatHidden: false,
};

/** Feed, inbox and saved items come from the Spring API; changes are shown at once and then synced. */
export const useApp = create<AppState>((set, get) => ({
  posts: [],
  savedPosts: [],
  postsLoaded: false,
  conversations: [],
  mentorQuestions: [],
  savedColleges: [],
  signedIn: false,
  authChecked: false,
  user: null,
  advisorOpen: false,
  authOpen: false,
  toast: null,
  miniChatConversationId: null,
  miniChatMinimized: false,
  miniChatHidden: false,
  messageSoundsEnabled: typeof window !== 'undefined' && window.localStorage.getItem('academix.message-sounds') === 'true',

  loadFeed: async () => {
    try {
      const page = await fetchFeed({ tab: 'for-you' });
      set({ posts: page.items, postsLoaded: true });
    } catch (reason) {
      set({ postsLoaded: true });
      get().showToast(errorMessage(reason, t('errors.feed', 'Unable to load the feed.')), 'error');
    }
  },

  showPost: async (postId) => {
    try {
      const post = await fetchPost(postId);
      set((s) => ({ posts: [post, ...s.posts.filter((item) => item.id !== postId)] }));
    } catch (reason) {
      get().showToast(errorMessage(reason, t('errors.feed', 'Unable to load the feed.')), 'error');
    }
  },

  loadSavedPosts: async () => {
    const userId = get().user?.id;
    const page = await fetchFeed({ bookmarked: true });
    if (get().user?.id === userId) set({ savedPosts: page.items });
  },

  loadConversations: async () => {
    if (!get().user) return;
    try {
      const items = await fetchConversations();
      const previous = get().conversations;
      const before = previous.reduce((sum, item) => sum + (item.unread ? 1 : 0), 0);
      const conversations = items.map((item) => toConversation(item, previous.find((old) => old.id === item.id)));
      const pending = previous.filter((item) => !items.some((fresh) => fresh.id === item.id) && item.messages.length === 0);
      set({ conversations: [...pending, ...conversations] });
      const after = conversations.reduce((sum, item) => sum + (item.unread ? 1 : 0), 0);
      const state = get();
      if (after > before && state.messageSoundsEnabled && previous.length && 'AudioContext' in window) {
        try {
          playMessageNotification();
        } catch {
          // Sound is optional.
        }
      }
    } catch {
      // Polling failures are retried on the next tick.
    }
  },

  loadConversation: async (conversationId) => {
    try {
      const detail = await fetchConversation(conversationId);
      set((s) => ({
        conversations: s.conversations.some((item) => item.id === conversationId)
          ? updateConversation(s.conversations, conversationId, (item) => toConversation(detail, item))
          : [toConversation(detail), ...s.conversations],
      }));
    } catch {
      // A conversation that is still being created on the server is filled in later.
    }
  },

  // Voting the same way again removes the vote.
  vote: (postId, direction) => {
    if (!get().user) {
      set({ authOpen: true });
      return;
    }
    set((s) => ({
      posts: updatePost(s.posts, postId, (p) => {
        const next = p.myVote === direction ? 0 : direction;
        const likes = p.likes + (next === 1 ? 1 : 0) - (p.myVote === 1 ? 1 : 0);
        const dislikes = p.dislikes + (next === -1 ? 1 : 0) - (p.myVote === -1 ? 1 : 0);
        return { ...p, likes, dislikes, votes: likes - dislikes, myVote: next };
      }),
    }));
    votePost(postId, direction)
      .then((post) => set((s) => ({ posts: updatePost(s.posts, postId, (p) => ({ ...post, comments: p.comments })) })))
      .catch((reason) => get().showToast(errorMessage(reason, t('errors.vote', 'Unable to save your vote.')), 'error'));
  },

  toggleBookmark: (postId) => {
    const user = get().user;
    if (!user) {
      set({ authOpen: true });
      return;
    }
    const userId = user.id;
    const currentPost = get().posts.find((post) => post.id === postId)
      ?? get().savedPosts.find((post) => post.id === postId);
    const wasBookmarked = currentPost?.bookmarked ?? false;
    set((s) => ({
      posts: updatePost(s.posts, postId, (post) => ({ ...post, bookmarked: !post.bookmarked })),
      savedPosts: wasBookmarked
        ? s.savedPosts.filter((post) => post.id !== postId)
        : currentPost
          ? [{ ...currentPost, bookmarked: true }, ...s.savedPosts.filter((post) => post.id !== postId)]
          : s.savedPosts,
    }));
    toggleBookmarkRequest(postId)
      .then((post) => {
        if (get().user?.id !== userId) return;
        set((s) => ({
          posts: updatePost(s.posts, postId, (item) => ({ ...post, comments: item.comments })),
          savedPosts: post.bookmarked
            ? [{ ...post, comments: currentPost?.comments ?? post.comments }, ...s.savedPosts.filter((item) => item.id !== postId)]
            : s.savedPosts.filter((item) => item.id !== postId),
        }));
      })
      .catch((reason) => {
        if (get().user?.id !== userId) return;
        set((s) => ({
          posts: updatePost(s.posts, postId, (post) => ({ ...post, bookmarked: wasBookmarked })),
          savedPosts: wasBookmarked && currentPost
            ? [currentPost, ...s.savedPosts.filter((post) => post.id !== postId)]
            : s.savedPosts.filter((post) => post.id !== postId),
        }));
        get().showToast(errorMessage(reason, t('errors.bookmark', 'Unable to update saved posts.')), 'error');
      });
  },

  addComment: (postId, text) => {
    if (!get().user) {
      set({ authOpen: true });
      return;
    }
    addCommentRequest(postId, text)
      .then((comment) => set((s) => ({
        posts: updatePost(s.posts, postId, (p) => ({ ...p, comments: [...p.comments, comment], commentCount: p.commentCount + 1 })),
      })))
      .catch((reason) => get().showToast(errorMessage(reason, t('errors.comment', 'Unable to post your comment.')), 'error'));
  },

  publish: async (input) => {
    if (!get().user) {
      set({ authOpen: true });
      return false;
    }
    try {
      const post = await createPost(input);
      const mappedPost = toPost(post);
      if (input.attachment || input.poll || input.courseLink) {
        savePostAttachmentMetadata(post.id, {
          ...(input.attachment ? { attachment: input.attachment } : {}),
          ...(input.poll ? { poll: input.poll } : {}),
          ...(input.courseLink ? { courseLink: input.courseLink } : {}),
        });
        if (input.attachment?.type === 'pdf' && input.pdfBlob) {
          await savePdfBlob(post.id, input.pdfBlob);
        }
      }
      if (input.attachment) mappedPost.attachment = input.attachment;
      if (input.poll) mappedPost.poll = input.poll;
      if (input.courseLink) mappedPost.courseLink = input.courseLink;
      if (post.status === 'published') set((s) => ({ posts: [mappedPost, ...s.posts] }));
      return true;
    } catch (reason) {
      get().showToast(errorMessage(reason, t('errors.publish', 'Unable to publish your post.')), 'error');
      return false;
    }
  },

  createGroup: ({ name, bio, picture, members }) => {
    const state = get();
    const selectedMembers = members.filter((member) => member.id !== state.user?.id);
    const memberIds = [...new Set(selectedMembers.map((member) => member.id))];
    if (memberIds.length < 2) {
      get().showToast(t('inbox.groupNeedsMembers', 'A group needs at least 2 other members.'), 'error');
      return null;
    }
    const groupName = name.trim();
    if (!groupName) {
      get().showToast(t('inbox.groupNeedsName', 'Enter a group name.'), 'error');
      return null;
    }
    const currentUserName = state.user ? displayName(state.user.name, state.user.email) : 'You';
    const currentUser: GroupMember = {
      id: state.user?.id ?? 'current-user',
      name: currentUserName,
      ...(state.user?.photo ? { avatar: state.user.photo } : {}),
      ...(canUseProfileFrames(state.user) && state.user?.profileFrame ? { profileFrame: state.user.profileFrame } : {}),
      universityOrRole: state.user?.university ?? tr('Group admin'),
      isAdmin: true,
      isCurrentUser: true,
    };
    const groupMembers = [currentUser, ...selectedMembers.map((member) => ({ ...member, isAdmin: false, isCurrentUser: false }))];
    const conversationId = `group-${crypto.randomUUID()}`;
    const conversation: Conversation = {
      id: conversationId,
      groupBio: bio.trim(),
      groupPicture: picture,
      groupCreatedAt: new Date().toISOString(),
      groupAdminId: currentUser.id,
      groupMembers,
      groupSharedPosts: [],
      groupSharedLinks: [],
      groupSharedDocuments: [],
      category: 'Group',
      timeAgo: t('time.justNow', 'Just now'),
      title: groupName,
      preview: t('inbox.groupCreated', 'Group created'),
      from: groupName,
      fromMeta: tr('{p0} members', { p0: groupMembers.length }),
      messages: [],
      unread: false,
    };
    set((current) => ({
      conversations: [conversation, ...current.conversations],
      miniChatConversationId: conversationId,
      miniChatMinimized: false,
      miniChatHidden: false,
    }));
    createGroupConversation({ id: conversationId, name: groupName, bio: bio.trim(), ...(picture ? { picture } : {}), memberIds })
      .then((created) => set((s) => ({ conversations: updateConversation(s.conversations, conversationId, (item) => toConversation(created, item)) })))
      .catch((reason) => {
        set((s) => ({
          conversations: s.conversations.filter((item) => item.id !== conversationId),
          miniChatConversationId: s.miniChatConversationId === conversationId ? null : s.miniChatConversationId,
        }));
        get().showToast(errorMessage(reason, t('errors.group', 'Unable to create the group.')), 'error');
      });
    return conversationId;
  },

  saveMentorQuestion: async (input) => {
    if (!get().user) {
      set({ authOpen: true });
      return false;
    }
    try {
      await api(`/api/mentors/${encodeURIComponent(input.mentorId)}/questions`, { method: 'POST', body: { question: input.question } });
      set((state) => ({ mentorQuestions: [...state.mentorQuestions, { ...input, createdAt: new Date().toISOString() }] }));
      return true;
    } catch (reason) {
      get().showToast(errorMessage(reason, t('errors.question', 'Unable to send your question.')), 'error');
      return false;
    }
  },

  markRead: (conversationId) => {
    const conversation = get().conversations.find((item) => item.id === conversationId);
    set((s) => ({ conversations: updateConversation(s.conversations, conversationId, (item) => ({ ...item, unread: false })) }));
    if (conversation?.unread && get().user) {
      void markConversationRead(conversationId)
        .then(() => window.dispatchEvent(new Event('academix:notifications-changed')))
        .catch(() => get().showToast(t('errors.notificationSync', 'Unable to sync notification status'), 'error'));
    }
  },

  reply: (conversationId, text) => {
    const state = get();
    const sender = displayName(state.user?.name, state.user?.email);
    set((s) => ({
      conversations: updateConversation(s.conversations, conversationId, (item) => ({
        ...item,
        messages: [...item.messages, { author: sender, time: t('time.justNow', 'Just now'), text, isMe: true }],
        preview: text,
        timeAgo: t('time.justNow', 'Just now'),
        suggestedReply: undefined,
      })),
    }));
    sendMessage(conversationId, text)
      .then(() => get().loadConversation(conversationId))
      .catch((reason) => get().showToast(errorMessage(reason, t('errors.message', 'Unable to send your message.')), 'error'));
  },

  toggleSavedCollege: (collegeId) => {
    if (!get().user) {
      set({ authOpen: true });
      return;
    }
    set((s) => ({
      savedColleges: s.savedColleges.includes(collegeId)
        ? s.savedColleges.filter((id) => id !== collegeId)
        : [...s.savedColleges, collegeId],
    }));
    api<{ id: string; saved: boolean }>(`/api/colleges/${encodeURIComponent(collegeId)}/save`, { method: 'POST' })
      .then((college) => set((s) => ({
        savedColleges: college.saved
          ? [...new Set([...s.savedColleges, collegeId])]
          : s.savedColleges.filter((id) => id !== collegeId),
      })))
      .catch((reason) => get().showToast(errorMessage(reason, t('errors.saveCollege', 'Unable to update saved universities.')), 'error'));
  },

  setSignedIn: (signedIn) => set({
    signedIn,
    authChecked: true,
    ...(signedIn ? {} : signedOutState),
  }),
  setAuthenticatedUser: (user) => {
    const changed = get().user?.id !== user.id;
    set({
      user,
      signedIn: true,
      authChecked: true,
      ...(changed ? { ...signedOutState, user } : {}),
    });
    if (changed) {
      void get().loadConversations();
      void get().loadFeed();
      api<{ id: string }[]>('/api/colleges/saved')
        .then((colleges) => set({ savedColleges: colleges.map((college) => college.id) }))
        .catch(() => undefined);
    }
  },
  setAdvisorOpen: (advisorOpen) => set({ advisorOpen }),
  setAuthOpen: (authOpen) => set({ authOpen }),
  setMiniChatConversationId: (miniChatConversationId) => {
    set({
      miniChatConversationId,
      ...(!miniChatConversationId ? { miniChatMinimized: false, miniChatHidden: false } : { miniChatHidden: false }),
    });
    if (miniChatConversationId) void get().loadConversation(miniChatConversationId);
  },
  setMiniChatMinimized: (miniChatMinimized) => set({ miniChatMinimized }),
  setMiniChatHidden: (miniChatHidden) => set({ miniChatHidden }),
  setMessageSoundsEnabled: (messageSoundsEnabled) => {
    window.localStorage.setItem('academix.message-sounds', String(messageSoundsEnabled));
    set({ messageSoundsEnabled });
  },
  openMiniChatForPerson: (person) => {
    const state = get();
    if (!state.user) {
      set({ authOpen: true });
      return '';
    }
    const conversationId = directConversationId(state.user.id, person.id);
    if (!state.conversations.some((conversation) => conversation.id === conversationId)) {
      set((current) => ({
        conversations: [{
          id: conversationId,
          contactId: person.id,
          ...(person.avatar ? { contactAvatar: person.avatar } : {}),
          ...(person.profileFrame ? { contactProfileFrame: person.profileFrame } : {}),
          category: 'Direct message',
          timeAgo: t('time.justNow', 'Just now'),
          title: person.name,
          preview: '',
          from: person.name,
          fromMeta: person.subtitle,
          messages: [],
          unread: false,
        }, ...current.conversations],
      }));
    }
    set({ miniChatConversationId: conversationId, miniChatMinimized: false, miniChatHidden: false });
    openDirectConversation(person.id)
      .then((conversation) => set((s) => ({
        conversations: updateConversation(s.conversations, conversationId, (item) => toConversation(conversation, item)),
      })))
      .catch((reason) => {
        set((s) => ({
          conversations: s.conversations.filter((item) => item.id !== conversationId || item.messages.length > 0),
          miniChatConversationId: s.miniChatConversationId === conversationId ? null : s.miniChatConversationId,
        }));
        get().showToast(errorMessage(reason, t('errors.directMessage', 'Unable to open this conversation.')), 'error');
      });
    return conversationId;
  },

  showToast: (message, icon = 'check_circle') => {
    const id = ++toastId;
    set({ toast: { id, message, icon } });
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 2600);
  },
}));

export const useUnreadCount = () => useApp((s) => s.conversations.filter((conversation) => conversation.unread).length);
