import { useI18n, useT, tr } from '../i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Avatar, Icon, Modal, cx } from '../components/ui';
import { sanitizeRichText } from '../components/RichText';
import { useCatalog, useColleges } from '../catalogStore';
import { displayName } from '../data/userIdentity';
import { canAnswerQuestion } from '../data/postTypes';
import type { Post, PostType } from '../data/types';
import { fetchPost } from '../contentService';
import { useApp } from '../store';
import { canUseProfileFrames } from '../data/profileFrames';

const MAX = 4000;
const MIN_BODY = 40;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 20 * 1024 * 1024;
const MAX_PDF_SIZE = 10 * 1024 * 1024;
const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const videoTypes = ['video/mp4', 'video/webm'];
const emojis = ['😀', '😂', '😊', '😍', '🥳', '🤔', '👏', '🙌', '👍', '❤️', '🎓', '📚', '🧠', '💡', '🔬', '✨', '✅', '🎉', '🙏', '🚀'];

function nextLocalMinute() {
  const date = new Date();
  date.setSeconds(0, 0);
  date.setMinutes(date.getMinutes() + 1);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function postAuthorCredential(user: { university?: string; graduationYear?: number; verificationStatus: 'pending' | 'unverified' | 'verified' | 'rejected' } | null) {
  if (!user) return '';

  const credentialParts: string[] = [];
  const university = user.university?.trim();
  if (university) credentialParts.push(tr(university));

  if (Number.isFinite(user.graduationYear) && user.graduationYear) {
    credentialParts.push(`'${String(user.graduationYear).slice(-2)}`);
  }

  if (user.verificationStatus === 'verified') credentialParts.push(tr('Verified'));
  return credentialParts.join(' ');
}

function hasTextInFormat(editor: HTMLElement, tags: string[]) {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (node.textContent?.trim()) {
      let parent = node.parentElement;
      while (parent && parent !== editor) {
        if (tags.includes(parent.tagName)) return true;
        parent = parent.parentElement;
      }
    }
    node = walker.nextNode();
  }
  return false;
}

function wrapEditorText(editor: HTMLElement, tag: 'strong' | 'em', existingTags: string[]) {
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let node = walker.nextNode();
  while (node) {
    if (node.textContent?.trim()) {
      let parent = node.parentElement;
      let alreadyFormatted = false;
      while (parent && parent !== editor) {
        if (existingTags.includes(parent.tagName)) {
          alreadyFormatted = true;
          break;
        }
        parent = parent.parentElement;
      }
      if (!alreadyFormatted) textNodes.push(node as Text);
    }
    node = walker.nextNode();
  }
  for (const textNode of textNodes) {
    const wrapper = document.createElement(tag);
    textNode.parentNode?.replaceChild(wrapper, textNode);
    wrapper.appendChild(textNode);
  }
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error(tr('Unable to read the selected file.')));
    };
    reader.onerror = () => reject(reader.error ?? new Error(tr('Unable to read the selected file.')));
    reader.readAsDataURL(file);
  });
}

export default function ComposePage() {
  const t = useT();
  const culture = useI18n((state) => state.culture);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const publish = useApp((s) => s.publish);
  const user = useApp((s) => s.user);
  const showToast = useApp((s) => s.showToast);
  const intent = searchParams.get('intent');
  const answerQuestionId = searchParams.get('replyTo');
  const loadedQuestion = useApp((s) => answerQuestionId ? s.posts.find((post) => post.id === answerQuestionId) : undefined);
  // Opened from a link: the question may not be in the loaded feed yet.
  const [fetchedQuestion, setFetchedQuestion] = useState<Post | null>(null);
  const answerQuestion = loadedQuestion ?? (fetchedQuestion?.id === answerQuestionId ? fetchedQuestion : undefined);
  const answerIntent = intent === 'answer';
  const colleges = useColleges();
  const canSubmitAnswer = Boolean(answerIntent && answerQuestion && canAnswerQuestion(user, answerQuestion, colleges));
  const answerPermissionError = answerIntent && !canSubmitAnswer
    ? tr('Only students, alumni, or faculty at this university can answer another member’s question.')
    : '';

  useEffect(() => {
    if (!answerIntent || !answerQuestionId || loadedQuestion) return;
    let active = true;
    fetchPost(answerQuestionId).then((post) => { if (active) setFetchedQuestion(post); }).catch(() => undefined);
    return () => { active = false; };
  }, [answerIntent, answerQuestionId, loadedQuestion]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const editorSelectionRef = useRef<Range | null>(null);

  const [title, setTitle] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [bodyText, setBodyText] = useState('');
  const composerForums = useCatalog((s) => s.forums);
  const [forum, setForum] = useState(composerForums[0] ?? 'Undergrad Admissions & Essays');
  const [saving, setSaving] = useState(false);
  const [replyVisibility, setReplyVisibility] = useState('Everyone');
  const [anonymous, setAnonymous] = useState(false);
  // Stored in English like every event text; localized only for display.
  const partnershipCompetitions = useCatalog((state) => state.events)
    .filter(({ filterMetadata }) => filterMetadata?.participation.some((value) => value === 'Team-Based' || value === 'Team Formation Available'))
    .map((event) => event.title);
  const [partnershipCompetition, setPartnershipCompetition] = useState('');
  const [draftPartnershipCompetition, setDraftPartnershipCompetition] = useState('');
  const [partnershipModalOpen, setPartnershipModalOpen] = useState(false);
  const [image, setImage] = useState<{ fileName: string; src: string } | null>(null);
  const [video, setVideo] = useState<{ fileName: string; src: string } | null>(null);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [pdf, setPdf] = useState<{ fileName: string; size: number; blob: Blob } | null>(null);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollDuration, setPollDuration] = useState(24);
  const [pollError, setPollError] = useState('');
  const [poll, setPoll] = useState<{ question: string; options: string[]; durationHours: number; votes: number[]; voters: string[] } | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [courseUrl, setCourseUrl] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [linkError, setLinkError] = useState('');
  const [courseLink, setCourseLink] = useState<{ url: string; title?: string } | null>(null);
  const [mediaError, setMediaError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleMin, setScheduleMin] = useState(nextLocalMinute);
  const [scheduleAt, setScheduleAt] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [scheduleError, setScheduleError] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [activeFormats, setActiveFormats] = useState({ bold: false, italic: false, quote: false, code: false, heading: false });
  const [pendingInlineMarks, setPendingInlineMarks] = useState({ bold: false, italic: false });
  const universityId = answerIntent ? answerQuestion?.universityId : searchParams.get('university');
  const university = colleges.find((college) => college.id === universityId);
  const askingAffiliatedStudents = intent === 'question' && Boolean(university);
  const postType: PostType = answerIntent ? 'answer' : askingAffiliatedStudents ? 'question' : 'normal';

  const dirty = Boolean(title || bodyText || image || video || pdf || poll || courseLink || scheduledFor || partnershipCompetition);
  const error =
    title.trim().length < 8 ? tr('Add a descriptive title (8+ characters)') : bodyText.trim().length < MIN_BODY ? tr('Write at least {p0} characters', { p0: MIN_BODY }) : null;

  useEffect(() => {
    if (!scheduleOpen) return;
    const refreshMinimum = () => {
      const minimum = nextLocalMinute();
      setScheduleMin(minimum);
      setScheduleAt((current) => !current || current < minimum ? minimum : current);
    };
    refreshMinimum();
    const interval = window.setInterval(refreshMinimum, 1000);
    return () => window.clearInterval(interval);
  }, [scheduleOpen]);

  // Sayfadan ayrılırken kaydedilmemiş taslak uyarısı.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const applyFormat = (command: string, value?: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const canPendInlineMark = !el.innerText.trim() && (command === 'bold' || command === 'italic');
    if (canPendInlineMark) {
      const mark = command as 'bold' | 'italic';
      const nextValue = !pendingInlineMarks[mark];
      setPendingInlineMarks((current) => ({ ...current, [mark]: !current[mark] }));
      setActiveFormats((current) => ({ ...current, [mark]: nextValue }));
    }
    el.focus();
    document.execCommand(command, false, value);
    setBodyHtml(el.innerHTML);
    setBodyText(el.innerText);
    if (!canPendInlineMark) updateActiveFormats();
  };

  const updateActiveFormats = useCallback(() => {
    const editor = bodyRef.current;
    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode;
    if (!editor || !anchorNode || !editor.contains(anchorNode)) {
      setActiveFormats({ bold: false, italic: false, quote: false, code: false, heading: false });
      return;
    }
    const range = selection.rangeCount ? selection.getRangeAt(0) : null;
    if (range && editor.contains(range.startContainer)) editorSelectionRef.current = range.cloneRange();

    const hasAncestor = (tags: string[]) => {
      let node: Node | null = anchorNode;
      if (node.nodeType === Node.TEXT_NODE) node = node.parentNode;
      while (node && node !== editor) {
        if (node instanceof HTMLElement && tags.includes(node.tagName)) return true;
        node = node.parentNode;
      }
      return false;
    };
    const blockFormat = document.queryCommandValue('formatBlock').toLowerCase().replace(/[<>]/g, '');
    const isEmpty = !editor.innerText.trim();

    setActiveFormats({
      bold: hasAncestor(['B', 'STRONG']) || document.queryCommandState('bold') || (isEmpty && pendingInlineMarks.bold),
      italic: hasAncestor(['I', 'EM']) || document.queryCommandState('italic') || (isEmpty && pendingInlineMarks.italic),
      quote: hasAncestor(['BLOCKQUOTE']) || blockFormat === 'blockquote',
      code: hasAncestor(['PRE']) || blockFormat === 'pre',
      heading: hasAncestor(['H2']) || blockFormat === 'h2',
    });
  }, [pendingInlineMarks]);

  useEffect(() => {
    document.addEventListener('selectionchange', updateActiveFormats);
    return () => document.removeEventListener('selectionchange', updateActiveFormats);
  }, [updateActiveFormats]);

  const updateEditor = (el: HTMLDivElement) => {
    if (el.innerText.trim()) {
      if (pendingInlineMarks.bold && !hasTextInFormat(el, ['B', 'STRONG'])) wrapEditorText(el, 'strong', ['B', 'STRONG']);
      if (pendingInlineMarks.italic && !hasTextInFormat(el, ['I', 'EM'])) wrapEditorText(el, 'em', ['I', 'EM']);
      setPendingInlineMarks({ bold: false, italic: false });
    }
    let text = el.innerText;
    if (text.length > MAX) {
      text = text.slice(0, MAX);
      el.innerText = text;
    }
    setBodyText(text);
    setBodyHtml(el.innerHTML);
  };

  const insertEmoji = (emoji: string) => {
    const editor = bodyRef.current;
    const selection = window.getSelection();
    if (!editor || !selection) return;

    editor.focus();
    const range = editorSelectionRef.current && editor.contains(editorSelectionRef.current.startContainer)
      ? editorSelectionRef.current.cloneRange()
      : document.createRange();
    if (!editorSelectionRef.current || !editor.contains(editorSelectionRef.current.startContainer)) {
      range.selectNodeContents(editor);
      range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
    range.deleteContents();
    const emojiNode = document.createTextNode(emoji);
    range.insertNode(emojiNode);
    range.setStartAfter(emojiNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    editorSelectionRef.current = range.cloneRange();
    updateEditor(editor);
  };

  const openSchedule = () => {
    const minimum = nextLocalMinute();
    setScheduleMin(minimum);
    setScheduleAt(scheduledFor || minimum);
    setScheduleError('');
    setScheduleOpen(true);
  };

  const saveSchedule = () => {
    if (error) {
      setScheduleError(tr('Add a title and write at least 40 characters before setting a schedule.'));
      return;
    }
    const selectedDate = new Date(scheduleAt);
    if (!scheduleAt || Number.isNaN(selectedDate.getTime()) || selectedDate <= new Date()) {
      const minimum = nextLocalMinute();
      setScheduleMin(minimum);
      setScheduleAt(minimum);
      setScheduleError(tr('Choose a date and time in the future.'));
      return;
    }
    setScheduledFor(scheduleAt);
    setScheduleOpen(false);
    showToast(tr('Schedule time saved in this composer'), 'schedule');
  };

  const leave = () => (dirty ? setConfirmDiscard(true) : navigate(-1));

  const replyVisibilityValue = replyVisibility === 'Only my connections' ? 'connections' : replyVisibility === 'No one' ? 'none' : 'everyone';

  const save = async (draft: boolean) => {
    if (answerIntent && !canSubmitAnswer) {
      showToast(answerPermissionError, 'error');
      return;
    }
    if (error || saving) return;
    setSaving(true);
    const ok = await publish({
      title: title.trim(),
      body: sanitizeRichText(bodyHtml).trim(),
      forum,
      anonymous,
      image: image ?? undefined,
      video: video ?? undefined,
      attachment: pdf ? { fileName: pdf.fileName, meta: formatFileSize(pdf.size), size: pdf.size, type: 'pdf' } : undefined,
      pdfBlob: pdf?.blob,
      poll: poll ?? undefined,
      courseLink: courseLink ?? undefined,
      universityId: university?.id,
      replyVisibility: replyVisibilityValue,
      ...(draft ? { draft: true } : scheduledFor ? { scheduledFor: new Date(scheduledFor).toISOString() } : {}),
      partnershipCompetition: partnershipCompetition || undefined,
      postType,
      ...(postType === 'answer' && answerQuestion ? { parentPostId: answerQuestion.id } : {}),
    });
    setSaving(false);
    if (!ok) return;
    showToast(draft
      ? tr('Saved as private draft')
      : scheduledFor
        ? tr('Scheduled for {p0}', { p0: new Date(scheduledFor).toLocaleString() })
        : anonymous ? tr('Dispatch published anonymously') : tr('Dispatch published to the feed'), draft ? 'save' : 'send');
    navigate('/');
  };
  const submit = () => void save(false);

  const selectMedia = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setMediaUploading(true);
    const isImage = imageTypes.includes(file.type);
    const isVideo = videoTypes.includes(file.type);
    if (!isImage && !isVideo) {
      setImage(null);
      setVideo(null);
      setMediaError(tr('Choose a JPG, PNG, WebP, GIF, MP4, or WebM file.'));
      setMediaUploading(false);
      return;
    }
    const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
    if (file.size > maxSize) {
      setImage(null);
      setVideo(null);
      setMediaError(isImage ? tr('Choose a picture no larger than 5 MB.') : tr('Choose a video no larger than 20 MB.'));
      setMediaUploading(false);
      return;
    }
    try {
      const media = { fileName: file.name, src: await readFileAsDataUrl(file) };
      setImage(isImage ? media : null);
      setVideo(isVideo ? media : null);
      setMediaError('');
    } catch {
      setImage(null);
      setVideo(null);
      setMediaError(tr('Unable to read this file. Please try another one.'));
    } finally {
      setMediaUploading(false);
    }
  };

  const selectPdf = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setMediaError(tr('Choose a PDF file.'));
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      setMediaError(tr('Choose a PDF no larger than 10 MB.'));
      return;
    }
    setMediaUploading(false);
    setPdfUploading(true);
    setPdfProgress(0);
    const reader = new FileReader();
    reader.onprogress = (progress) => {
      if (progress.lengthComputable) setPdfProgress(Math.round((progress.loaded / progress.total) * 100));
    };
    reader.onerror = () => {
      setPdf(null);
      setPdfUploading(false);
      setMediaError(tr('Unable to upload this PDF. Please try another file.'));
    };
    reader.onload = () => {
      setPdf({ fileName: file.name, size: file.size, blob: file });
      setPdfProgress(100);
      setPdfUploading(false);
      setMediaError('');
    };
    reader.readAsArrayBuffer(file);
  };

  const authorName = anonymous ? tr('Anonymous Scholar') : user ? displayName(user.name, user.email) : tr('Sign in to post');
  const authorCredential = postAuthorCredential(user);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-3xl font-semibold text-primary">
            {answerIntent
              ? university ? tr('Answer a campus question at {p0}', { p0: tr(university.name) }) : tr('Answer a campus question')
              : askingAffiliatedStudents ? tr('Ask the campus community at {p0}', { p0: tr(university?.name ?? '') }) : tr('Collegiate Post Composer')}
          </h1>
          <p className="mt-1 text-on-surface-variant">
            {answerIntent
              ? tr('Share an answer with students, alumni, and faculty from this university.')
              : askingAffiliatedStudents
              ? tr('Ask a question for this university’s campus community.')
              : tr('Draft verified dispatches, syllabus teardowns, or admissions advice for the network.')}
          </p>
        </div>
        <button type="button" onClick={leave} className="btn-ghost">
          <Icon name="close" /> {tr('Back to Feed')}
        </button>
      </div>

      {answerPermissionError && <p role="alert" className="mb-4 rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-error">{answerPermissionError}</p>}

      <div className="grid gap-6">
        <section className="card space-y-5 p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Avatar src={anonymous ? undefined : user?.photo || undefined} name={anonymous ? '?' : authorName} size={44} profileFrame={anonymous || !canUseProfileFrames(user) ? undefined : user?.profileFrame} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{authorName}</div>
              {(anonymous || authorCredential) && (
                <div className="flex items-center gap-1 text-xs text-on-surface-variant">
                  <Icon name="school" className="!text-[14px]" />
                  {anonymous
                    ? user?.verificationStatus === 'verified'
                      ? tr('Identity hidden • Verified')
                      : tr('Identity hidden')
                    : authorCredential}
                </div>
              )}
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <span>{t('compose.postAnonymously', 'Post Anonymously')}</span>
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="peer sr-only" />
              <span className="relative h-6 w-11 rounded-full bg-outline-variant transition peer-checked:bg-secondary after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
            </label>
          </div>

          {answerIntent && answerQuestion && (
            <div className="rounded-lg bg-surface-container-low px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">{tr('Question you’re answering')}</p>
              <p className="mt-1 font-semibold text-primary">{answerQuestion.title}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-outline-variant/50 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-primary">{tr('Competition partnership')}</p>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {tr('Find teammates for a competition or team event.')}
                {partnershipCompetition && <span className="ml-1 font-semibold text-secondary">{tr(partnershipCompetition)}</span>}
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <span className="sr-only">{tr('Enable competition partnership')}</span>
              <input
                type="checkbox"
                checked={Boolean(partnershipCompetition)}
                onChange={(event) => {
                  if (event.target.checked) {
                    setDraftPartnershipCompetition(partnershipCompetition);
                    setPartnershipModalOpen(true);
                  } else {
                    setPartnershipCompetition('');
                  }
                }}
                className="peer sr-only"
              />
              <span className="relative h-6 w-11 rounded-full bg-outline-variant transition peer-checked:bg-secondary after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
            </label>
            {partnershipCompetition && (
              <button
                type="button"
                onClick={() => {
                  setDraftPartnershipCompetition(partnershipCompetition);
                  setPartnershipModalOpen(true);
                }}
                className="text-sm font-semibold text-secondary hover:underline"
              >
                {tr('Change')}
              </button>
            )}
          </div>

          <label className="block text-sm font-semibold">
            {tr('Who can reply?')}
            <select value={replyVisibility} onChange={(event) => setReplyVisibility(event.target.value)} className="input mt-1.5">
              <option value="Only my connections">{t('compose.onlyMyConnections', 'Only my connections')}</option>
              <option value="Everyone">{t('compose.everyone', 'Everyone')}</option>
              <option value="No one">{t('compose.noOne', 'No one')}</option>
            </select>
          </label>

          {university && (
            <div className="flex items-center gap-2 rounded-lg bg-secondary-fixed px-3 py-2 text-sm text-on-secondary-fixed">
              <Icon name="account_balance" />
              <span>
                {answerIntent ? tr('Answer tagged to') : askingAffiliatedStudents ? tr('Question tagged to') : tr('Experience tagged to')} <strong>{tr(university.name)}</strong>
              </span>
            </div>
          )}

          <label className="block text-sm font-semibold">
            {tr('Target Forum')}
            <select value={forum} onChange={(e) => setForum(e.target.value)} className="input mt-1.5">
              {composerForums.map((f) => (
                <option key={f} value={f}>{tr(f)}</option>
              ))}
            </select>
          </label>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={answerIntent ? tr('Title for your answer') : askingAffiliatedStudents ? tr('What would you like to ask?') : tr('Title of Academic Dispatch')}
            className="input !py-3 font-headline !text-xl font-semibold"
          />

          <div className="overflow-hidden rounded-xl border border-outline-variant/60 focus-within:border-secondary/50 focus-within:ring-2 focus-within:ring-secondary/20">
            <div className="flex flex-wrap items-center gap-0.5 border-b border-outline-variant/50 bg-surface-container-low px-2 py-1.5">
              {[
                ['format_bold', () => applyFormat('bold'), 'Bold', 'bold'],
                ['format_italic', () => applyFormat('italic'), 'Italic', 'italic'],
                ['format_quote', () => applyFormat('formatBlock', 'blockquote'), 'Quote', 'quote'],
                ['code', () => applyFormat('formatBlock', 'pre'), 'Code block', 'code'],
                ['title', () => applyFormat('formatBlock', 'h2'), 'Heading', 'heading'],
              ].map(([icon, fn, label, format]) => {
                const active = activeFormats[format as keyof typeof activeFormats];
                return (
                  <button
                    key={label as string}
                    type="button"
                    title={tr(label as string)}
                    aria-label={tr(label as string)}
                    aria-pressed={active}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={fn as () => void}
                    className={cx(
                      'rounded-md p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                      active ? 'bg-secondary text-white shadow-sm ring-1 ring-secondary' : 'text-on-surface-variant hover:bg-white',
                    )}
                  >
                    <Icon name={icon as string} />
                  </button>
                );
              })}
              <button
                type="button"
                title={tr('Insert emoji')}
                aria-label={tr('Insert emoji')}
                aria-expanded={emojiOpen}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setEmojiOpen((open) => !open)}
                className={cx('rounded-md p-2 transition-colors', emojiOpen ? 'bg-secondary text-white' : 'text-on-surface-variant hover:bg-white')}
              >
                <Icon name="mood" />
              </button>
              <div className="flex-1" />
              <input
                ref={mediaInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                onChange={selectMedia}
                className="sr-only"
                aria-label={tr('Choose a picture or video to attach')}
              />
              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-secondary hover:bg-white"
              >
                <Icon name="perm_media" className="!text-[17px]" /> {tr('Add Picture/Video')}
              </button>
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={selectPdf}
                className="sr-only"
                aria-label={tr('Choose a PDF file')}
              />
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-secondary hover:bg-white"
              >
                <Icon name="picture_as_pdf" className="!text-[17px]" /> {tr('PDF Dossier')}
              </button>
              <button
                type="button"
                onClick={() => { setPollError(''); setPollOpen(true); }}
                className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-secondary hover:bg-white"
              >
                <Icon name="poll" className="!text-[17px]" /> {tr('Student Poll')}
              </button>
              <button
                type="button"
                onClick={() => { setLinkError(''); setLinkOpen(true); }}
                className="flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-secondary hover:bg-white"
              >
                <Icon name="link" className="!text-[17px]" /> {tr('Course Link')}
              </button>
            </div>
            {emojiOpen && (
              <div role="group" aria-label={tr('Choose an emoji')} className="flex flex-wrap gap-1 border-b border-outline-variant/50 bg-white px-3 py-2">
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={tr('Insert {p0}', { p0: emoji })}
                    title={tr('Insert {p0}', { p0: emoji })}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => { insertEmoji(emoji); setEmojiOpen(false); }}
                    className="rounded-lg p-2 text-xl transition hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <div
              ref={bodyRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label={tr('Write your academic dispatch')}
              aria-multiline="true"
              data-placeholder={answerIntent ? tr('Write your answer...') : askingAffiliatedStudents ? tr('Write your question for affiliated students...') : tr('Share syllabus teardowns, admissions advice, or research openings...')}
              onInput={(event) => updateEditor(event.currentTarget)}
              className="editor-content min-h-72 max-h-[32rem] overflow-y-auto bg-white px-4 py-3 text-[15px] leading-relaxed outline-none"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-on-surface-variant">
            <span>{t('compose.formattingIsAppliedAsYou', 'Formatting is applied as you write')}</span>
            <span className={cx('font-semibold', bodyText.length > MAX * 0.9 && 'text-error')}>
              {tr('{p0} / {p1} characters', { p0: bodyText.length.toLocaleString(culture), p1: MAX.toLocaleString(culture) })}
            </span>
          </div>

          {pdf && (
            <div className="rounded-xl border border-outline-variant/60 p-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-fixed text-secondary">
                  <Icon name="picture_as_pdf" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{pdf.fileName}</p>
                  <p className="text-xs text-on-surface-variant">{formatFileSize(pdf.size)}</p>
                  {pdfUploading && <p className="mt-1 text-xs font-medium text-secondary">{tr('Uploading')} {pdfProgress}%</p>}
                </div>
                <button type="button" onClick={() => { setPdf(null); setPdfProgress(0); setPdfUploading(false); }} className="btn-ghost !h-8 !px-2 text-error" aria-label={tr('Remove {p0}', { p0: pdf.fileName })}>
                  <Icon name="close" /> {tr('Remove')}
                </button>
              </div>
              {pdfUploading && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-container"><div className="h-full rounded-full bg-secondary transition-all" style={{ width: `${pdfProgress}%` }} /></div>}
            </div>
          )}

          {poll && (
            <div className="rounded-xl border border-outline-variant/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{tr('Student Poll')}</p>
                  <p className="mt-1 font-semibold text-primary">{poll.question}</p>
                  <p className="mt-1 text-xs text-on-surface-variant">{poll.options.join(' · ')}</p>
                </div>
                <button type="button" onClick={() => setPoll(null)} className="btn-ghost !h-8 shrink-0 !px-2 text-error" aria-label={tr('Remove poll')}>
                  <Icon name="close" /> {tr('Remove')}
                </button>
              </div>
            </div>
          )}

          {courseLink && (
            <div className="flex items-center gap-3 rounded-xl border border-outline-variant/60 p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-fixed text-secondary"><Icon name="link" /></span>
              <a href={courseLink.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 text-sm font-semibold text-secondary hover:underline">
                <span className="block truncate">{courseLink.title || courseLink.url}</span>
                {courseLink.title && <span className="block truncate text-xs font-normal text-on-surface-variant">{courseLink.url}</span>}
              </a>
              <button type="button" onClick={() => setCourseLink(null)} className="btn-ghost !h-8 shrink-0 !px-2 text-error" aria-label={tr('Remove course link')}>
                <Icon name="close" /> {tr('Remove')}
              </button>
            </div>
          )}

          {(image || video) && (
            <div className="rounded-xl border border-outline-variant/60 p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-sm font-semibold">{image?.fileName ?? video?.fileName}</span>
                <button
                  type="button"
                  onClick={() => { setImage(null); setVideo(null); }}
                  className="btn-ghost !h-8 !px-2 text-error"
                  aria-label={tr('Remove {p0}', { p0: image?.fileName ?? video?.fileName ?? '' })}
                >
                  <Icon name="close" /> {tr('Remove')}
                </button>
              </div>
              {image
                ? <img src={image.src} alt={tr('Preview of {p0}', { p0: image.fileName })} className="max-h-64 max-w-full rounded-lg object-contain" />
                : video && <video src={video.src} controls preload="metadata" aria-label={tr('Preview of {p0}', { p0: video.fileName })} className="max-h-64 max-w-full rounded-lg" />}
            </div>
          )}
          {mediaError && <p role="alert" className="text-sm font-medium text-error">{mediaError}</p>}

          <div className="border-t border-outline-variant/50 pt-5">
            <span className={cx('mb-3 flex items-center gap-1 text-xs font-semibold', error ? 'text-on-surface-variant' : 'text-on-tertiary-container')}>
              <Icon name={error ? 'info' : 'check_circle'} className="!text-[16px]" />
              {answerPermissionError || error || tr('Ready to publish')}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => (dirty ? setConfirmDiscard(true) : null)} disabled={!dirty} className="btn-ghost !text-error">
              <Icon name="delete" /> {tr('Discard Draft')}
            </button>
            <button type="button" onClick={openSchedule} className="btn-outline">
              <Icon name="schedule" /> {scheduledFor ? tr('Edit Schedule') : tr('Schedule')}
            </button>
            <div className="flex-1" />
            <button type="button" disabled={!dirty || Boolean(error) || saving || mediaUploading || pdfUploading} onClick={() => void save(true)} className="btn-outline">
              {tr('Save as Private Draft')}
            </button>
            <button type="button" disabled={Boolean(error) || Boolean(answerPermissionError) || saving || mediaUploading || pdfUploading} onClick={submit} className="btn-primary">
              <Icon name="send" /> {answerIntent ? tr('Publish Answer') : askingAffiliatedStudents ? tr('Publish Question') : tr('Publish Dispatch')}
            </button>
          </div>
          {scheduledFor && (
            <p role="status" className="flex items-center gap-2 text-sm text-secondary">
              <Icon name="schedule" />
              {tr('Schedule selected for {p0}.', { p0: new Date(scheduledFor).toLocaleString() })}
            </p>
          )}
        </section>

      </div>

      <Modal open={confirmDiscard} onClose={() => setConfirmDiscard(false)} label={tr('Discard draft')} width="max-w-sm">
        <div className="p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-container text-error">
            <Icon name="delete" />
          </span>
          <h2 className="mt-3 font-headline text-xl font-semibold text-primary">{tr('Discard Draft?')}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">{t('compose.areYouSureYouWant', 'Are you sure you want to discard your draft? All unsaved dispatch text will be cleared.')}</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" className="btn-outline" onClick={() => setConfirmDiscard(false)}>
              {tr('Continue Editing')}
            </button>
            <button type="button" className="btn bg-error text-white hover:bg-error/90" onClick={() => navigate('/')}>
              {tr('Discard')}
            </button>
          </div>
        </div>
      </Modal>
      <Modal open={scheduleOpen} onClose={() => setScheduleOpen(false)} label={tr('Schedule post')} width="max-w-md">
        <div className="space-y-4 p-6">
          <div>
            <h2 className="font-headline text-xl font-semibold text-primary">{t('compose.schedulePost', 'Schedule post')}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{t('compose.chooseAFutureDateAnd', 'Choose a future date and time for this post.')}</p>
          </div>
          <label className="block text-sm font-semibold">
            {tr('Date and time')}
            <input
              type="datetime-local"
              value={scheduleAt}
              min={scheduleMin}
              step={60}
              onChange={(event) => { setScheduleAt(event.target.value); setScheduleError(''); }}
              className="input mt-1.5"
            />
          </label>
          <p className="text-xs text-on-surface-variant">{t('compose.scheduledPostsPublishAutomatically', 'Your post will be published automatically at the selected time.')}</p>
          {scheduleError && <p role="alert" className="text-sm font-medium text-error">{scheduleError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setScheduleOpen(false)} className="btn-outline">{t('compose.cancel', 'Cancel')}</button>
            <button type="button" onClick={saveSchedule} className="btn-primary">
              <Icon name="schedule" /> {tr('Save Schedule')}
            </button>
          </div>
        </div>
      </Modal>
      <Modal open={pollOpen} onClose={() => setPollOpen(false)} label={tr('Create student poll')} width="max-w-lg">
        <div className="space-y-4 p-6">
          <div>
            <h2 className="font-headline text-xl font-semibold text-primary">{tr('Create student poll')}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{tr('Ask a question and let students choose an option.')}</p>
          </div>
          <label className="block text-sm font-semibold">
            {tr('Poll question')}
            <input value={pollQuestion} onChange={(event) => { setPollQuestion(event.target.value); setPollError(''); }} className="input mt-1.5" placeholder={tr('Enter a question')} />
          </label>
          <div className="space-y-2">
            {pollOptions.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  value={option}
                  onChange={(event) => setPollOptions((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
                  className="input"
                  placeholder={tr('Option {p0}', { p0: index + 1 })}
                  aria-label={tr('Option {p0}', { p0: index + 1 })}
                />
                {pollOptions.length > 2 && (
                  <button type="button" onClick={() => setPollOptions((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="btn-ghost shrink-0 !px-2 text-error" aria-label={tr('Remove option {p0}', { p0: index + 1 })}>
                    <Icon name="close" />
                  </button>
                )}
              </div>
            ))}
          </div>
          {pollOptions.length < 6 && (
            <button type="button" onClick={() => setPollOptions((current) => [...current, ''])} className="btn-ghost !px-2">
              <Icon name="add" /> {tr('Add option')}
            </button>
          )}
          <label className="block text-sm font-semibold">
            {tr('Poll duration')}
            <select value={pollDuration} onChange={(event) => setPollDuration(Number(event.target.value))} className="input mt-1.5">
              <option value={24}>{tr('24 hours')}</option>
              <option value={72}>{tr('3 days')}</option>
              <option value={168}>{tr('7 days')}</option>
              <option value={720}>{tr('30 days')}</option>
            </select>
          </label>
          {pollError && <p role="alert" className="text-sm font-medium text-error">{pollError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPollOpen(false)} className="btn-outline">{tr('Cancel')}</button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                const options = pollOptions.map((option) => option.trim()).filter(Boolean);
                if (!pollQuestion.trim()) {
                  setPollError(tr('Enter a poll question.'));
                  return;
                }
                if (options.length < 2) {
                  setPollError(tr('Add at least two poll options.'));
                  return;
                }
                setPoll({ question: pollQuestion.trim(), options, durationHours: pollDuration, votes: options.map(() => 0), voters: [] });
                setPollOpen(false);
              }}
            >
              {tr('Add poll')}
            </button>
          </div>
        </div>
      </Modal>
      <Modal open={linkOpen} onClose={() => setLinkOpen(false)} label={tr('Add course link')} width="max-w-md">
        <div className="space-y-4 p-6">
          <div>
            <h2 className="font-headline text-xl font-semibold text-primary">{tr('Add course link')}</h2>
          </div>
          <label className="block text-sm font-semibold">
            {tr('URL')}
            <input value={courseUrl} onChange={(event) => { setCourseUrl(event.target.value); setLinkError(''); }} type="url" className="input mt-1.5" placeholder="https://example.com/course" />
          </label>
          <label className="block text-sm font-semibold">
            {tr('Optional title')}
            <input value={courseTitle} onChange={(event) => setCourseTitle(event.target.value)} className="input mt-1.5" placeholder={tr('Course title')} />
          </label>
          {linkError && <p role="alert" className="text-sm font-medium text-error">{linkError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLinkOpen(false)} className="btn-outline">{tr('Cancel')}</button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                try {
                  const parsed = new URL(courseUrl.trim());
                  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
                  setCourseLink({ url: parsed.toString(), ...(courseTitle.trim() ? { title: courseTitle.trim() } : {}) });
                  setLinkOpen(false);
                } catch {
                  setLinkError(tr('Enter a valid http or https URL.'));
                }
              }}
            >
              {tr('Add link')}
            </button>
          </div>
        </div>
      </Modal>
      <Modal open={partnershipModalOpen} onClose={() => setPartnershipModalOpen(false)} label={tr('Choose a competition')} width="max-w-md">
        <div className="space-y-4 p-6">
          <div>
            <h2 className="font-headline text-xl font-semibold text-primary">{tr('Find competition teammates')}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{tr('Choose the competition or team event you want to assemble a team for.')}</p>
          </div>
          <label className="block text-sm font-semibold">
            {tr('Competition or event')}
            <select
              value={draftPartnershipCompetition}
              onChange={(event) => setDraftPartnershipCompetition(event.target.value)}
              className="input mt-1.5"
            >
              <option value="">{tr('Select a competition or event')}</option>
              {partnershipCompetitions.map((competition) => (
                <option key={competition} value={competition}>{tr(competition)}</option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setPartnershipModalOpen(false)}>{tr('Cancel')}</button>
            <button
              type="button"
              className="btn-primary"
              disabled={!draftPartnershipCompetition}
              onClick={() => {
                setPartnershipCompetition(draftPartnershipCompetition);
                setPartnershipModalOpen(false);
              }}
            >
              {tr('Save partnership')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
