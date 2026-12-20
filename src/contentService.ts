import { api, timeAgo } from './api';
import { loadPostAttachmentMetadata } from './attachmentStorage';
import type { Conversation, GroupMember, Person, Post } from './data/types';

/* ---------- API shapes (Spring backend) ---------- */

interface ApiComment {
  id: number;
  author: Person;
  text: string;
  createdAt: string;
}

export interface ApiPost {
  id: string;
  author: Person;
  authorType: Post['authorType'];
  authorIsMentor: boolean;
  createdAt: string;
  publishedAt?: string;
  title?: string;
  body: string;
  channelId: string;
  forum?: string;
  universityId?: string;
  partnershipCompetition?: string;
  postType?: Post['postType'];
  parentPostId?: string;
  authorUserId?: string;
  attachment?: Post['attachment'];
  image?: Post['image'];
  video?: Post['video'];
  poll?: Post['poll'];
  courseLink?: Post['courseLink'];
  votes: number;
  likes: number;
  dislikes: number;
  myVote: -1 | 0 | 1;
  commentCount: number;
  comments: ApiComment[];
  bookmarked: boolean;
  tabs: Post['tabs'];
  status: 'published' | 'draft' | 'scheduled';
  scheduledFor?: string;
  canReply: boolean;
  mine: boolean;
}

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  hasMore: boolean;
}

interface ApiMessage {
  id: number;
  authorId: string;
  author: string;
  authorAvatar?: string;
  text: string;
  createdAt: string;
  isMe: boolean;
}

interface ApiConversation {
  id: string;
  type: 'direct' | 'group';
  category: string;
  title: string;
  from: string;
  fromMeta?: string;
  preview: string;
  lastMessageAt: string;
  unread: boolean;
  contactId?: string;
  contactAvatar?: string;
  contactRole?: string;
  contactProfileSubtitle?: string;
  groupBio?: string;
  groupPicture?: string;
  groupCreatedAt?: string;
  groupAdminId?: string;
  groupMembers?: GroupMember[];
  messages?: ApiMessage[];
  groupSharedPosts?: { id: string; title: string; author: string; time: string; href: string }[];
  groupSharedLinks?: { url: string; sender: string; date: string }[];
  groupSharedDocuments?: { id: number; fileName: string; size: string; sender: string; date: string; downloadUrl: string }[];
}

/* ---------- mapping to the frontend types ---------- */

export function toPost(post: ApiPost): Post {
  const stored = loadPostAttachmentMetadata(post.id) as {
    attachment?: Post['attachment'];
    poll?: Post['poll'];
    courseLink?: Post['courseLink'];
  } | undefined;
  return {
    id: post.id,
    author: post.author,
    authorType: post.authorType,
    timeAgo: timeAgo(post.publishedAt ?? post.createdAt),
    publishedAt: post.publishedAt ?? post.createdAt,
    ...(post.title ? { title: post.title } : {}),
    body: post.body,
    channelId: post.channelId,
    ...(post.universityId ? { universityId: post.universityId } : {}),
    ...(post.partnershipCompetition ? { partnershipCompetition: post.partnershipCompetition } : {}),
    ...(post.attachment ? { attachment: post.attachment } : {}),
    ...(post.image ? { image: post.image } : {}),
    ...(post.video ? { video: post.video } : {}),
    ...(stored?.attachment ? { attachment: stored.attachment } : {}),
    ...(stored?.poll ? { poll: stored.poll } : {}),
    ...(stored?.courseLink ? { courseLink: stored.courseLink } : {}),
      ...(post.poll ? { poll: post.poll } : {}),
      ...(post.courseLink ? { courseLink: post.courseLink } : {}),
    postType: post.postType ?? 'normal',
    ...(post.parentPostId ? { parentPostId: post.parentPostId } : {}),
    ...(post.authorUserId ? { authorUserId: post.authorUserId } : {}),
    mine: post.mine,
    votes: post.votes,
    likes: post.likes,
    dislikes: post.dislikes,
    myVote: post.myVote,
    commentCount: post.commentCount,
    comments: post.comments.map((comment) => ({ author: comment.author, timeAgo: timeAgo(comment.createdAt), text: comment.text })),
    bookmarked: post.bookmarked,
    tabs: post.tabs,
    authorIsMentor: post.authorIsMentor,
  };
}

export function toConversation(conversation: ApiConversation, previous?: Conversation): Conversation {
  return {
    id: conversation.id,
    category: conversation.category,
    timeAgo: timeAgo(conversation.lastMessageAt),
    title: conversation.title,
    preview: conversation.preview,
    from: conversation.from,
    fromMeta: conversation.fromMeta ?? '',
    unread: conversation.unread,
    ...(conversation.contactId ? { contactId: conversation.contactId } : {}),
    ...(conversation.contactAvatar ? { contactAvatar: conversation.contactAvatar } : {}),
    ...(conversation.contactRole ? { contactRole: conversation.contactRole } : {}),
    ...(conversation.contactProfileSubtitle ? { contactProfileSubtitle: conversation.contactProfileSubtitle } : {}),
    ...(conversation.type === 'group' ? {
      groupBio: conversation.groupBio ?? '',
      ...(conversation.groupPicture ? { groupPicture: conversation.groupPicture } : {}),
      ...(conversation.groupCreatedAt ? { groupCreatedAt: conversation.groupCreatedAt } : {}),
      ...(conversation.groupAdminId ? { groupAdminId: conversation.groupAdminId } : {}),
      groupMembers: conversation.groupMembers ?? previous?.groupMembers ?? [],
    } : {}),
    messages: conversation.messages
      ? conversation.messages.map((message) => ({ author: message.author, time: timeAgo(message.createdAt), text: message.text, isMe: message.isMe }))
      : previous?.messages ?? [],
    ...(conversation.groupSharedPosts ? {
      groupSharedPosts: conversation.groupSharedPosts.map((post) => ({ ...post, time: timeAgo(post.time) })),
    } : previous?.groupSharedPosts ? { groupSharedPosts: previous.groupSharedPosts } : {}),
    ...(conversation.groupSharedLinks ? { groupSharedLinks: conversation.groupSharedLinks }
      : previous?.groupSharedLinks ? { groupSharedLinks: previous.groupSharedLinks } : {}),
    ...(conversation.groupSharedDocuments ? {
      groupSharedDocuments: conversation.groupSharedDocuments.map((doc) => ({ ...doc, id: String(doc.id) })),
    } : previous?.groupSharedDocuments ? { groupSharedDocuments: previous.groupSharedDocuments } : {}),
  };
}

/** Same id the backend gives a direct chat, so it can be opened before the server answers. */
export function directConversationId(firstUserId: string, secondUserId: string) {
  return firstUserId < secondUserId ? `direct-${firstUserId}-${secondUserId}` : `direct-${secondUserId}-${firstUserId}`;
}

/* ---------- feed ---------- */

export interface FeedQuery {
  tab?: 'for-you' | 'trending' | 'latest' | 'essays';
  channel?: string;
  authorId?: string;
  bookmarked?: boolean;
  q?: string;
  page?: number;
  size?: number;
}

export async function fetchFeed(query: FeedQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  if (!params.has('size')) params.set('size', '50');
  const page = await api<Page<ApiPost>>(`/api/posts?${params}`);
  return { ...page, items: page.items.map(toPost) };
}

export async function fetchPost(id: string) {
  return toPost(await api<ApiPost>(`/api/posts/${encodeURIComponent(id)}`));
}

export interface PostInput {
  title: string;
  body: string;
  forum: string;
  anonymous?: boolean;
  image?: Post['image'];
  video?: Post['video'];
  attachment?: Post['attachment'];
  poll?: Post['poll'];
  courseLink?: Post['courseLink'];
  postType?: Post['postType'];
  parentPostId?: string;
  universityId?: string;
  partnershipCompetition?: string;
  replyVisibility?: 'everyone' | 'connections' | 'none';
  draft?: boolean;
  scheduledFor?: string;
}

export async function createPost(input: PostInput) {
  return api<ApiPost>('/api/posts', { method: 'POST', body: input });
}

export async function votePost(id: string, direction: 1 | -1) {
  return toPost(await api<ApiPost>(`/api/posts/${encodeURIComponent(id)}/vote`, { method: 'POST', body: { direction: String(direction) } }));
}

export async function toggleBookmark(id: string) {
  return toPost(await api<ApiPost>(`/api/posts/${encodeURIComponent(id)}/bookmark`, { method: 'POST' }));
}

/** Interest signals for the personal feed; losing one is harmless, so errors are ignored. */
export function sendReadingTime(id: string, seconds: number) {
  api(`/api/posts/${encodeURIComponent(id)}/read`, { method: 'POST', body: { seconds }, keepalive: true }).catch(() => undefined);
}

export function sendShare(id: string) {
  api(`/api/posts/${encodeURIComponent(id)}/share`, { method: 'POST' }).catch(() => undefined);
}

export async function addComment(id: string, text: string) {
  const comment = await api<ApiComment>(`/api/posts/${encodeURIComponent(id)}/comments`, { method: 'POST', body: { text } });
  return { author: comment.author, timeAgo: timeAgo(comment.createdAt), text: comment.text };
}

export interface Channel {
  id: string;
  name: string;
  count: string;
  color: string;
}

export const fetchChannels = () => api<Channel[]>('/api/channels');

/* ---------- inbox ---------- */

export async function fetchConversations() {
  return api<ApiConversation[]>('/api/conversations');
}

export async function fetchConversation(id: string) {
  return api<ApiConversation>(`/api/conversations/${encodeURIComponent(id)}`);
}

export async function openDirectConversation(userId: string) {
  return api<ApiConversation>('/api/conversations/direct', { method: 'POST', body: { userId } });
}

export async function createGroupConversation(input: { id: string; name: string; bio: string; picture?: string; memberIds: string[] }) {
  return api<ApiConversation>('/api/conversations/groups', { method: 'POST', body: input });
}

export async function sendMessage(conversationId: string, text: string) {
  return api<ApiMessage>(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, { method: 'POST', body: { text } });
}

export async function markConversationRead(conversationId: string) {
  return api(`/api/conversations/${encodeURIComponent(conversationId)}/read`, { method: 'POST' });
}

export async function uploadConversationDocument(conversationId: string, file: { fileName: string; contentType: string; base64: string }) {
  return api(`/api/conversations/${encodeURIComponent(conversationId)}/documents`, { method: 'POST', body: file });
}
