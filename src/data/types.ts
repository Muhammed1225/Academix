import type { EventFilterMetadata } from './eventFilterOptions';

/** Credential Protocol: ağdaki her hesabın doğrulama seviyesi. */
export type Verification = 'gold' | 'edu' | 'prospective' | 'unverified';

export const verificationLabel: Record<Verification, string> = {
  gold: 'Gold Verified',
  edu: 'Institution Verified',
  prospective: 'Prospective',
  unverified: 'Unverified Account',
};

export interface Person {
  id: string;
  name: string;
  subtitle: string;
  verification: Verification;
  avatar?: string;
  profileFrame?: string;
  /** Rozet üzerindeki özel metin (ör. "Gold Verified Dean"). */
  badge?: string;
  interests?: string[];
  about?: string;
  location?: string;
  education?: string;
  socialNetworks?: Partial<Record<'instagram' | 'linkedin' | 'youtube' | 'facebook', string>>;
}

export interface Comment {
  author: Person;
  timeAgo: string;
  text: string;
}

export type FeedTab = 'trending' | 'latest' | 'essays';
export type PostAuthorType = 'Prospective' | 'Student Scholar' | 'Faculty Representative';
export type PostType = 'normal' | 'question' | 'answer';

export interface Post {
  id: string;
  author: Person;
  authorUserId?: string;
  authorType?: PostAuthorType;
  postType?: PostType;
  parentPostId?: string;
  timeAgo: string;
  /** ISO time the post was published (API posts). */
  publishedAt?: string;
  title?: string;
  body: string;
  channelId: string;
  universityId?: string;
  partnershipCompetition?: string;
  attachment?: { fileName: string; meta: string; src?: string; size?: number; type?: 'pdf' };
  image?: { fileName: string; src: string };
  video?: { fileName: string; src: string };
  poll?: { question: string; options: string[]; durationHours: number; votes: number[]; voters: string[] };
  courseLink?: { url: string; title?: string };
  /** The signed-in member wrote this post (set by the API). */
  mine?: boolean;
  votes: number;
  likes: number;
  dislikes: number;
  myVote: -1 | 0 | 1;
  commentCount: number;
  comments: Comment[];
  bookmarked: boolean;
  tabs: FeedTab[];
  /** Set by the API when the author has a mentor profile. */
  authorIsMentor?: boolean;
  /** Doğrulanmamış iddialar için topluluk denetim notu. */
}

export interface Channel {
  id: string;
  name: string;
  count: string;
  color: string;
}

export interface Event {
  id: string;
  photos: string[];
  filterMetadata?: EventFilterMetadata;
  time: string;
  location: string;
  format: string;
  entryRequirements: string;
  tag: string;
  title: string;
  description: string;
  host: string;
  attending?: number;
  /** True when the signed-in member has already applied. */
  applied?: boolean;
}

export interface Stat {
  label: string;
  value: string;
  tag?: string;
  note?: string;
  icon: string;
}

export type ConnectionRole = 'prospective' | 'scholar' | 'faculty';

export interface OfferedCourse {
  id?: number;
  /** Whether the signed-in user applied, and for which slot. */
  enrolled?: boolean;
  mySlot?: string;
  title: string;
  description: string;
  availableSlots: string[];
  capacity: number;
  enrolledCount: number;
}

export interface Mentor {
  id: string;
  name: string;
  role: ConnectionRole;
  avatar: string;
  rating: number;
  reviews: number;
  college: string;
  collegeShort: string;
  program: string;
  tags: string[];
  quote: string;
  responseTime: string;
  coursesOffered?: number;
  offeredCourses?: OfferedCourse[];
  followers?: number;
  feedbackComments?: Review[];
  /** TODO: Populate university and major directly from the mentor API. */
  major?: string;
  socialNetworks?: Partial<Record<'instagram' | 'linkedin' | 'youtube' | 'facebook', string>>;
}

export interface Discussion {
  votes: number;
  dislikes: number;
  tags: string[];
  askedBy: string;
  question: string;
  answerer: string;
  answererRole: string;
  answeredAgo: string;
  answer: string;
  answers: number;
  accuracy: number;
}

export interface Deadline {
  kind: string;
  name: string;
  sub: string;
  date: string;
  notice: string;
}

export interface MajorMetric {
  label: string;
  value: string;
  lines: string[];
  icon: string;
}

export interface PeerProgram {
  name: string;
  location: string;
  rank: string;
  acceptance: string;
  sat: string;
  tuition: string;
  specialty: string;
}

export interface TitledText {
  title: string;
  body: string;
  icon?: string;
}

export interface CareerRole {
  title: string;
  employers: string;
  comp: string;
}

export interface RelatedMajor {
  overlap: number;
  school: string;
  name: string;
  note: string;
}

export interface Major {
  id: string;
  tag: string;
  name: string;
  school: string;
  category: string;
  azAdmissionGroup?: 'I' | 'II' | 'III' | 'IV' | 'V';
  salary: string;
  acceptance: string;
  allocatedSeats?: number;
  dimStyleIllustrativeScores?: { year: number; points: number }[];
  /** Official DIM passing scores of the latest admission year ("Abituriyent" journal). */
  admissionScores?: {
    year: number;
    stateScore?: number;
    paidScore?: number;
    popular: boolean;
    riskMargin: number;
    studyForm: 'full-time' | 'part-time';
  };
  summary: string;
  degree?: string;
  metrics?: MajorMetric[];
  philosophy?: string[];
  pillars?: TitledText[];
  coursework?: string[];
  testsAndEdge?: string[];
  peers?: PeerProgram[];
  careerTracks?: TitledText[];
  roles?: CareerRole[];
  employers?: string[];
  related?: RelatedMajor[];
}

export interface College {
  id: string;
  slug?: string;
  name: string;
  shortName: string;
  location: string;
  founded: string;
  kind: string;
  heroImage: string;
  description: string;
  mentorCount: number;
  questionCount: number;
  majorCount: number;
  address: string;
  stats: Stat[];
  mentors: Mentor[];
  discussions: Discussion[];
  deadlines: Deadline[];
  checklist: { label: string; required: boolean }[];
  salaries: { label: string; value: string; fraction: number }[];
  employers: string[];
  similar: { initials: string; name: string; meta: string }[];
  majorCategories: string[];
  majors: Major[];
}

export interface Message {
  author: string;
  time: string;
  text: string;
  isMe?: boolean;
}

export interface GroupMember {
  id: string;
  name: string;
  avatar?: string;
  profileFrame?: string;
  universityOrRole: string;
  isAdmin: boolean;
  isCurrentUser: boolean;
}

export interface GroupSharedPost {
  id: string;
  title: string;
  author: string;
  time: string;
  href: string;
}

export interface GroupSharedLink {
  url: string;
  sender: string;
  date: string;
}

export interface GroupSharedDocument {
  id: string;
  fileName: string;
  size: string;
  sender: string;
  date: string;
  downloadUrl: string;
}

export interface Conversation {
  id: string;
  groupBio?: string;
  groupPicture?: string;
  groupCreatedAt?: string;
  groupAdminId?: string;
  groupMembers?: GroupMember[];
  groupSharedPosts?: GroupSharedPost[];
  groupSharedLinks?: GroupSharedLink[];
  groupSharedDocuments?: GroupSharedDocument[];
  contactId?: string;
  contactAvatar?: string;
  contactProfileFrame?: string;
  contactRole?: string;
  contactProfileSubtitle?: string;
  category: string;
  timeAgo: string;
  title: string;
  preview: string;
  from: string;
  fromMeta: string;
  messages: Message[];
  unread: boolean;
  suggestedReply?: string;
}

export interface JourneySection {
  title: string;
  subtitle: string;
  icon: string;
  items: { title: string; subtitle: string; body?: string; trailing?: string }[];
}

export interface Workshop {
  date: string;
  attended: number;
  title: string;
  body: string;
}

export interface Review {
  name: string;
  avatar: string;
  badge: string;
  role: string;
  text: string;
  date: string;
  helpful: number;
}

export interface MentorProfile {
  id: string;
  name: string;
  avatar: string;
  cover: string;
  classOf: string;
  headline: string;
  degree: string;
  location: string;
  languages: string;
  university?: string;
  tags?: string[];
  stats: { value: string; label: string }[];
  offeredCourses?: OfferedCourse[];
  about: string[];
  wishIKnew: string[];
  tracks: TitledText[];
  posts: Post[];
  journeyIntro: string;
  journey: JourneySection[];
  nextSession?: Workshop & { seats: number };
  workshops: Workshop[];
  rating: number;
  reviewCount: number;
  ratingBreakdown: number[];
  reviews: Review[];
  socialNetworks?: Partial<Record<'instagram' | 'linkedin' | 'youtube' | 'facebook', string>>;
}
