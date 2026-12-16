import { useT, tr, trParts } from '../i18n';
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import PostCard from '../components/PostCard';
import AchievementSection from '../components/AchievementSection';
import EducationSection from '../components/EducationSection';
import ExperienceSection from '../components/ExperienceSection';
import VolunteeringSection from '../components/VolunteeringSection';
import RichText, { sanitizeRichText } from '../components/RichText';
import { Avatar, Icon, Tag, VerificationBadge } from '../components/ui';
import SearchableSelect from '../components/SearchableSelect';
import GoldVerificationSection from '../components/GoldVerificationSection';
import SubscriptionButton, { SubscriptionPlanBadge } from '../components/SubscriptionButton';
import ProfileFramesPicker from '../components/ProfileFramesPicker';
import { canUseProfileFrames, type ProfileFrameId } from '../data/profileFrames';
import { useSubscriptionStore } from '../subscriptionStore';
import {
  readIdentityDocument,
  validateGoldVerification,
  type GoldVerificationErrors,
  type VerificationMethod,
} from '../components/goldVerification';
import { saveProfile } from '../authService';
import { majors as majorOptions, universities, universityNameForId, universityOptionId } from '../data/educationOptions';
import { defaultInterestEmoji, interestEmojis, interests as interestOptions } from '../data/interestOptions';
import { fetchFeed } from '../contentService';
import { sendConnectionRequest } from '../connectionService';
import { errorMessage } from '../api';
import { searchPeople } from '../peopleService';
import type { Person, Post } from '../data/types';
import { displayName } from '../data/userIdentity';
import { useApp, type AuthenticatedUser, type ProfileBannerBackground } from '../store';
import { SocialNetworksEditor, SocialNetworksProfileControl, type SocialNetworks } from '../components/SocialNetworks';

const bannerBackgrounds: { id: ProfileBannerBackground; label: string; background: string }[] = [
  { id: 'academix', get label() { return tr('Academix blue'); }, background: 'linear-gradient(135deg, #315f91, #5aa6ad, #86c7ce)' },
  { id: 'deep-blue', get label() { return tr('Deep blue'); }, background: 'linear-gradient(135deg, #172554, #1d4ed8, #60a5fa)' },
  { id: 'ocean-teal', get label() { return tr('Ocean teal'); }, background: 'linear-gradient(135deg, #134e4a, #0f766e, #5eead4)' },
  { id: 'purple', get label() { return tr('Purple'); }, background: 'linear-gradient(135deg, #3b0764, #7e22ce, #c084fc)' },
  { id: 'sunset-orange', get label() { return tr('Sunset orange'); }, background: 'linear-gradient(135deg, #7c2d12, #ea580c, #fdba74)' },
  { id: 'emerald-green', get label() { return tr('Emerald green'); }, background: 'linear-gradient(135deg, #064e3b, #059669, #6ee7b7)' },
  { id: 'rose-pink', get label() { return tr('Rose pink'); }, background: 'linear-gradient(135deg, #881337, #e11d48, #fda4af)' },
  { id: 'slate-gray', get label() { return tr('Slate gray'); }, background: 'linear-gradient(135deg, #1e293b, #64748b, #cbd5e1)' },
  { id: 'midnight-dark', get label() { return tr('Midnight dark'); }, background: 'linear-gradient(135deg, #020617, #111827, #334155)' },
  { id: 'sky-blue', get label() { return tr('Sky blue'); }, background: 'linear-gradient(135deg, #075985, #0ea5e9, #bae6fd)' },
  { id: 'indigo', get label() { return tr('Indigo'); }, background: 'linear-gradient(135deg, #312e81, #4f46e5, #a5b4fc)' },
  { id: 'lavender', get label() { return tr('Lavender'); }, background: 'linear-gradient(135deg, #581c87, #a855f7, #e9d5ff)' },
  { id: 'coral', get label() { return tr('Coral'); }, background: 'linear-gradient(135deg, #9f1239, #fb7185, #fecdd3)' },
  { id: 'amber', get label() { return tr('Amber'); }, background: 'linear-gradient(135deg, #78350f, #f59e0b, #fde68a)' },
  { id: 'forest-green', get label() { return tr('Forest green'); }, background: 'linear-gradient(135deg, #14532d, #16a34a, #bbf7d0)' },
  { id: 'mint', get label() { return tr('Mint'); }, background: 'linear-gradient(135deg, #115e59, #2dd4bf, #ccfbf1)' },
  { id: 'berry', get label() { return tr('Berry'); }, background: 'linear-gradient(135deg, #701a75, #c026d3, #f0abfc)' },
  { id: 'copper', get label() { return tr('Copper'); }, background: 'linear-gradient(135deg, #431407, #c2410c, #fdba74)' },
];

function isCustomBannerColor(value: string): value is `#${string}` {
  return /^#[\da-f]{6}$/i.test(value);
}

function bannerBackgroundStyle(background: ProfileBannerBackground) {
  if (isCustomBannerColor(background)) return { background };
  return { background: bannerBackgrounds.find((preset) => preset.id === background)?.background ?? bannerBackgrounds[0].background };
}

function BannerImageCropper({
  src,
  position,
  zoom,
  onPositionChange,
}: {
  src: string;
  position: { x: number; y: number };
  zoom: number;
  onPositionChange: (position: { x: number; y: number }) => void;
}) {
  const drag = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  return (
    <div
      role="group"
      className="mt-4 aspect-[3/1] touch-none cursor-move overflow-hidden rounded-xl bg-surface-container-low"
      aria-label={tr('Drag image to reposition banner crop, then use the zoom slider')}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerMove={(event) => {
        if (!drag.current || drag.current.pointerId !== event.pointerId) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const deltaX = event.clientX - drag.current.x;
        const deltaY = event.clientY - drag.current.y;
        drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
        onPositionChange({
          x: Math.max(0, Math.min(100, position.x - (deltaX / bounds.width) * 100)),
          y: Math.max(0, Math.min(100, position.y - (deltaY / bounds.height) * 100)),
        });
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        className="h-full w-full select-none object-cover"
        style={{ objectPosition: `${position.x}% ${position.y}%`, transform: `scale(${zoom})` }}
      />
    </div>
  );
}

function BackgroundOptions({
  selected,
  disabled,
  onSelect,
}: {
  selected: ProfileBannerBackground | null;
  disabled: boolean;
  onSelect: (background: ProfileBannerBackground) => void;
}) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-3">
      {bannerBackgrounds.map((preset) => (
        <button
          key={preset.id}
          type="button"
          disabled={disabled}
          aria-label={preset.label}
          aria-pressed={selected === preset.id}
          onClick={() => onSelect(preset.id)}
          className={`group relative aspect-square rounded-xl border-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-wait ${selected === preset.id ? 'border-secondary ring-2 ring-secondary/20' : 'border-transparent hover:scale-105 hover:border-outline-variant'}`}
          style={{ background: preset.background }}
        >
          {selected === preset.id && (
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white bg-white text-[#0B5BD3] shadow-md">
                <Icon name="check" className="!text-[20px]" />
              </span>
            </span>
          )}
          <span className="sr-only">{preset.label}</span>
        </button>
      ))}
      <label className={`relative flex aspect-square cursor-pointer items-center justify-center rounded-xl border-2 transition hover:scale-105 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-secondary ${selected && isCustomBannerColor(selected) ? 'border-secondary ring-2 ring-secondary/20' : 'border-outline-variant'} ${disabled ? 'cursor-wait opacity-60' : ''}`}>
        <input
          type="color"
          value={selected && isCustomBannerColor(selected) ? selected : '#0B5BD3'}
          disabled={disabled}
          aria-label={tr('Choose a custom solid color')}
          onChange={(event) => {
            if (isCustomBannerColor(event.currentTarget.value)) onSelect(event.currentTarget.value);
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
        />
        <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[#0B5BD3] shadow">
          <Icon name="colorize" />
        </span>
        {selected && isCustomBannerColor(selected) && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white bg-white text-[#0B5BD3] shadow-md">
              <Icon name="check" className="!text-[20px]" />
            </span>
          </span>
        )}
        <span className="sr-only">{tr('Custom solid color')}</span>
      </label>
    </div>
  );
}

function BackgroundPickerPanel({
  selected,
  selectedImage,
  imagePosition,
  imageZoom,
  disabled,
  hasChanges,
  error,
  modal = false,
  onSelect,
  onUpload,
  onRemoveImage,
  onImagePositionChange,
  onImageZoomChange,
  onReset,
  onSave,
  onClose,
}: {
  selected: ProfileBannerBackground;
  selectedImage: string;
  imagePosition: { x: number; y: number };
  imageZoom: number;
  disabled: boolean;
  hasChanges: boolean;
  error: string;
  modal?: boolean;
  onSelect: (background: ProfileBannerBackground) => void;
  onUpload: (file: File) => void;
  onRemoveImage: () => void;
  onImagePositionChange: (position: { x: number; y: number }) => void;
  onImageZoomChange: (zoom: number) => void;
  onReset: () => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'colors' | 'image'>('colors');
  const titleId = modal ? 'background-picker-title-mobile' : 'background-picker-title-desktop';
  const colorsTabId = `${titleId}-colors`;
  const imageTabId = `${titleId}-image`;
  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const nextTab = event.key === 'Home' || event.key === 'ArrowLeft'
      ? 'colors'
      : 'image';
    setActiveTab(nextTab);
    document.getElementById(nextTab === 'colors' ? colorsTabId : imageTabId)?.focus();
  };

  return (
    <section role="dialog" aria-modal={modal} aria-labelledby={titleId} className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl border border-outline-variant/50 bg-white p-5 shadow-float sm:max-h-none sm:overflow-visible">
      <div className="flex items-center justify-between gap-3">
        <h2 id={titleId} className="font-body text-lg font-semibold text-primary">{tr('Change background')}</h2>
        <button type="button" disabled={disabled} onClick={onClose} className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low disabled:cursor-wait" aria-label={tr('Close background picker')}>
          <Icon name="close" />
        </button>
      </div>
      <div role="tablist" aria-label={tr('Background type')} className="mt-4 flex border-b border-outline-variant/50">
        <button
          type="button"
          id={colorsTabId}
          role="tab"
          aria-selected={activeTab === 'colors'}
          tabIndex={activeTab === 'colors' ? 0 : -1}
          aria-controls={`${colorsTabId}-panel`}
          onClick={() => setActiveTab('colors')}
          onKeyDown={handleTabKeyDown}
          className={`flex-1 border-b-2 px-3 py-2 text-sm font-semibold transition-colors ${activeTab === 'colors' ? 'border-secondary text-secondary' : 'border-transparent text-on-surface-variant hover:text-primary'}`}
        >
          {tr('Colors')}
        </button>
        <button
          type="button"
          id={imageTabId}
          role="tab"
          aria-selected={activeTab === 'image'}
          tabIndex={activeTab === 'image' ? 0 : -1}
          aria-controls={`${imageTabId}-panel`}
          onClick={() => setActiveTab('image')}
          onKeyDown={handleTabKeyDown}
          className={`flex-1 border-b-2 px-3 py-2 text-sm font-semibold transition-colors ${activeTab === 'image' ? 'border-secondary text-secondary' : 'border-transparent text-on-surface-variant hover:text-primary'}`}
        >
          {tr('Upload image')}
        </button>
      </div>
      {activeTab === 'colors' ? (
        <div id={`${colorsTabId}-panel`} role="tabpanel" aria-labelledby={colorsTabId}>
          <p className="mt-3 text-sm text-on-surface-variant">{tr('Choose a gradient or solid color for your profile banner.')}</p>
          <BackgroundOptions selected={selectedImage ? null : selected} disabled={disabled} onSelect={onSelect} />
        </div>
      ) : (
        <div id={`${imageTabId}-panel`} role="tabpanel" aria-labelledby={imageTabId} className="mt-4">
          <div className="mb-3 rounded-xl bg-surface-container-low px-3.5 py-3 text-sm text-on-surface-variant">
            <p className="mb-1.5 font-semibold text-primary">{tr('Image requirements')}</p>
            <ul className="space-y-1">
              <li>{tr('Recommended size: 1500 × 500 px (3:1 ratio)')}</li>
              <li>{tr('Minimum size: 1200 × 400 px')}</li>
              <li>{tr('Maximum file size: 5 MB')}</li>
              <li>{tr('Allowed formats: JPG, PNG, WebP')}</li>
            </ul>
          </div>
          <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 px-4 py-5 text-center transition hover:border-secondary hover:bg-surface-container-low">
            <Icon name="add_photo_alternate" className="text-secondary" />
            <span className="text-sm font-semibold text-primary">{selectedImage ? tr('Choose a different image') : tr('Choose a banner image')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={disabled}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) onUpload(file);
              }}
              className="sr-only"
              aria-label={tr('Upload banner image')}
            />
          </label>
          {selectedImage && <p className="mt-2 text-xs text-on-surface-variant">{tr('A banner image is selected.')}</p>}
          {error && (
            <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-error">
              <Icon name="error" className="mt-0.5 shrink-0 !text-[18px]" />
              <span>{error}</span>
            </p>
          )}
          {selectedImage && (
            <>
              <BannerImageCropper
                src={selectedImage}
                position={imagePosition}
                zoom={imageZoom}
                onPositionChange={onImagePositionChange}
              />
              <label className="mt-3 block text-sm font-medium text-on-surface">
                {tr('Zoom')}
                <input
                  type="range"
                  min="1"
                  max="2.5"
                  step="0.05"
                  value={imageZoom}
                  disabled={disabled}
                  onChange={(event) => onImageZoomChange(Number(event.currentTarget.value))}
                  className="mt-2 w-full accent-secondary"
                  aria-label={tr('Zoom banner image')}
                />
              </label>
              <button type="button" disabled={disabled} onClick={onRemoveImage} className="mt-2 text-sm font-semibold text-error hover:underline disabled:cursor-wait">
                {tr('Remove image')}
              </button>
            </>
          )}
        </div>
      )}
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" disabled={disabled} onClick={onReset} className="text-sm font-semibold text-secondary hover:underline disabled:cursor-wait">
          {tr('Reset to default')}
        </button>
        <div className="flex gap-2">
          <button type="button" disabled={disabled} onClick={onClose} className="btn-outline !h-9 !px-3 text-sm disabled:cursor-wait">
            {tr('Cancel')}
          </button>
          <button type="button" disabled={disabled || !hasChanges} onClick={onSave} className="btn-primary !h-9 !px-3 text-sm disabled:cursor-not-allowed">
            {tr('Save')}
          </button>
        </div>
      </div>
      {error && activeTab !== 'image' && (
        <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm text-error">
          <Icon name="error" className="mt-0.5 shrink-0 !text-[18px]" />
          <span>{error}</span>
        </p>
      )}
      {disabled && <p role="status" className="mt-3 text-sm text-on-surface-variant">{tr('Saving background…')}</p>}
    </section>
  );
}

type Role = Exclude<AuthenticatedUser['role'], 'mentor'>;

const roles: { id: Role; label: string; icon: string }[] = [
  { id: 'scholar', get label() { return tr('Student / Scholar'); }, icon: 'school' },
  { id: 'prospective', get label() { return tr('Prospective'); }, icon: 'person_search' },
  { id: 'faculty', get label() { return tr('Faculty Representative'); }, icon: 'account_balance' },
];

function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error(tr('Unable to read the selected image.')));
    reader.onerror = () => reject(reader.error ?? new Error(tr('Unable to read the selected image.')));
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(src: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error(tr('Unable to load the selected image.')));
    image.src = src;
  });
}

function imageCropPosition(value: string) {
  const [x, y] = value.split(' ').map(Number.parseFloat);
  return {
    x: Number.isFinite(x) ? Math.max(0, Math.min(100, x)) : 50,
    y: Number.isFinite(y) ? Math.max(0, Math.min(100, y)) : 50,
  };
}

function educationFor(user: AuthenticatedUser) {
  const education = [user.major, user.university].filter(Boolean).join(' • ');
  return [education, user.graduationYear ? `Class of ${user.graduationYear}` : ''].filter(Boolean).join(' • ');
}

function biographyForEditor(biography: string) {
  const document = new DOMParser().parseFromString(sanitizeRichText(biography), 'text/html');
  return document.body.textContent ?? '';
}

function roleLabel(role: AuthenticatedUser['role']) {
  return role === 'mentor' ? tr('Mentor') : roles.find((item) => item.id === role)?.label ?? role;
}

export function RoleChangePage() {
  const user = useApp((state) => state.user);
  const authChecked = useApp((state) => state.authChecked);
  const setAuthenticatedUser = useApp((state) => state.setAuthenticatedUser);
  const showToast = useApp((state) => state.showToast);
  const navigate = useNavigate();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [university, setUniversity] = useState(user?.role === 'prospective' && user.dreamUniversityId
    ? universityNameForId(user.dreamUniversityId) ?? user.university ?? ''
    : user?.university ?? '');
  const [major, setMajor] = useState(user?.major ?? '');
  const [graduationYear, setGraduationYear] = useState(user?.graduationYear?.toString() ?? '');
  const [requestGold, setRequestGold] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<VerificationMethod>('identity_document');
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [eduEmail, setEduEmail] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<GoldVerificationErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const needsEducation = selectedRole === 'scholar' || selectedRole === 'faculty';
  const validGraduationYear = Number.isInteger(Number(graduationYear)) &&
    Number(graduationYear) >= 2000 && Number(graduationYear) <= 2100;
  const formValid = Boolean(selectedRole) &&
    (!needsEducation || Boolean(university.trim() && major.trim())) &&
    (selectedRole !== 'scholar' || validGraduationYear) &&
    (!requestGold || Object.keys(validateGoldVerification({
      role: selectedRole === 'faculty' ? 'faculty' : 'scholar',
      requestGold,
      method: verificationMethod,
      eduEmail,
      document: identityDocument,
    })).length === 0);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedRole || !formValid || !user) return;
    setSaving(true);
    setError('');
    try {
      const encodedDocument = requestGold && verificationMethod === 'identity_document' && identityDocument
        ? await readIdentityDocument(identityDocument)
        : undefined;
      const result = await saveProfile({
        role: selectedRole,
        university,
        ...(selectedRole === 'prospective' ? { dreamUniversityId: universityOptionId(university) || null } : {}),
        major,
        graduationYear: selectedRole === 'scholar' ? Number(graduationYear) : null,
        requestGoldVerification: requestGold,
        ...(requestGold ? {
          verificationMethod,
          ...(verificationMethod === 'edu_email' ? { eduEmail: eduEmail.trim().toLowerCase() } : {}),
          ...(encodedDocument && identityDocument ? {
            identityDocument: {
              type: selectedRole === 'faculty' ? 'work_card' : 'student_card',
              mimeType: identityDocument.type,
              base64: encodedDocument,
            },
          } : {}),
        } : {}),
      });
      if (!result.ok || !result.user) {
        setError(result.error ?? tr('Unable to change your role. Please try again.'));
        return;
      }
      setAuthenticatedUser(result.user);
      showToast(result.user.verificationStatus === 'pending'
        ? tr('Your role has been updated; verification review is pending')
        : tr('Your role has been updated'));
      navigate('/', { replace: true });
    } catch {
      setError(tr('Unable to reach the profile service. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  if (!authChecked) return <div role="status" className="card mx-auto max-w-3xl p-8 text-center text-on-surface-variant">{tr('Loading your account…')}</div>;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className="mx-auto max-w-4xl">
      <button type="button" onClick={() => navigate('/profile?edit=true')} className="btn-ghost mb-5">
        <Icon name="arrow_back" /> {tr('Back to Edit Profile')}
      </button>
      <section className="card p-5 sm:p-8">
        <div>
          <p className="eyebrow text-secondary">{tr('Account details')}</p>
          <h1 ref={headingRef} tabIndex={-1} id="change-role-title" className="mt-1 font-headline text-2xl font-semibold text-primary sm:text-3xl">{tr('Change my role')}</h1>
          <p className="mt-2 text-sm text-on-surface-variant">{tr('Choose how you participate in the Academix community.')}</p>
        </div>
        <p className="mt-5 rounded-xl bg-surface-container-low px-3.5 py-3 text-sm font-medium text-on-surface">
          {tr('Current role:')} <span className="font-semibold">{roleLabel(user.role)}</span>
        </p>
        <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-6">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">{tr('Select a new role')}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {roles.filter((role) => role.id !== user.role).map((role) => (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={selectedRole === role.id}
                  onClick={() => {
                    setSelectedRole(role.id);
                    setUniversity(role.id === 'prospective'
                      ? universityNameForId(user.dreamUniversityId ?? '') ?? ''
                      : user.university ?? '');
                    setRequestGold(false);
                    setVerificationMethod('identity_document');
                    setIdentityDocument(null);
                    setEduEmail('');
                    setFieldErrors({});
                    setError('');
                  }}
                  className={`flex min-h-16 items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                    selectedRole === role.id
                      ? 'border-secondary bg-secondary-fixed text-secondary'
                      : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <Icon name={role.icon} />
                  {role.label}
                  {selectedRole === role.id && <Icon name="check" className="ml-auto" />}
                </button>
              ))}
            </div>
          </fieldset>
          {selectedRole && (
            <div className="space-y-4">
              <p className="text-sm text-on-surface-variant">{tr('Update the details required for your new role. Your name, email, and password will remain unchanged.')}</p>
              {selectedRole === 'prospective' ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <SearchableSelect label={tr('Dream University')} value={university} onChange={setUniversity} options={universities} optional />
                  <SearchableSelect label={tr('Dream Major')} value={major} onChange={setMajor} options={majorOptions} optional />
                </div>
              ) : (
                <>
                  <div className={`grid gap-4 ${selectedRole === 'scholar' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                    <SearchableSelect label={tr('University')} value={university} onChange={setUniversity} options={universities} />
                    <SearchableSelect label={selectedRole === 'faculty' ? tr('Major / Subject taught') : tr('Major')} value={major} onChange={setMajor} options={majorOptions} />
                    {selectedRole === 'scholar' && (
                      <label className="block text-sm font-semibold">
                        {tr('Graduation year')}
                        <select value={graduationYear} onChange={(event) => setGraduationYear(event.target.value)} className="input mt-2">
                          <option value="">{tr('Select graduation year')}</option>
                          {Array.from({ length: 32 }, (_, index) => String(2000 + index)).map((year) => <option key={year} value={year}>{year}</option>)}
                        </select>
                      </label>
                    )}
                  </div>
                  <GoldVerificationSection
                    role={selectedRole}
                    requestGold={requestGold}
                    setRequestGold={setRequestGold}
                    method={verificationMethod}
                    setMethod={setVerificationMethod}
                    document={identityDocument}
                    setDocument={setIdentityDocument}
                    eduEmail={eduEmail}
                    setEduEmail={setEduEmail}
                    errors={{
                      ...fieldErrors,
                      ...(requestGold ? validateGoldVerification({
                        role: selectedRole,
                        requestGold,
                        method: verificationMethod,
                        eduEmail,
                        document: identityDocument,
                      }) : {}),
                    }}
                    setErrors={setFieldErrors}
                  />
                </>
              )}
            </div>
          )}
          {error && <p role="alert" className="text-sm font-medium text-error">{error}</p>}
          <div className="flex flex-col-reverse justify-end gap-2 border-t border-outline-variant/50 pt-5 sm:flex-row">
            <button type="button" onClick={() => navigate('/profile?edit=true')} className="btn-ghost">{tr('Cancel')}</button>
            <button type="submit" disabled={!formValid || saving} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? tr('Saving…') : tr('Save')} <Icon name="check" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ProfileEditor({ user, onClose }: { user: AuthenticatedUser; onClose: () => void }) {
  const setAuthenticatedUser = useApp((state) => state.setAuthenticatedUser);
  const showToast = useApp((state) => state.showToast);
  const navigate = useNavigate();
  const [name, setName] = useState(displayName(user.name, user.email));
  const [photo, setPhoto] = useState(user.photo);
  const [profileFrame, setProfileFrame] = useState<ProfileFrameId | undefined>(user.profileFrame);
  const [framesOpen, setFramesOpen] = useState(false);
  const [biography, setBiography] = useState(() => biographyForEditor(user.biography));
  const [selectedInterests, setSelectedInterests] = useState(user.interests);
  const [interestsOpen, setInterestsOpen] = useState(false);
  const [location, setLocation] = useState(user.location ?? '');
  const [university, setUniversity] = useState(user.role === 'prospective'
    ? universityNameForId(user.dreamUniversityId ?? user.universityId ?? '') ?? user.university ?? ''
    : user.university ?? '');
  const [major, setMajor] = useState(user.major ?? '');
  const [graduationYear, setGraduationYear] = useState((user.graduationYear ?? user.expectedGraduationYear)?.toString() ?? '');
  const [degreeLevel, setDegreeLevel] = useState(user.degreeLevel ?? 'bachelors');
  const [programmeDurationYears, setProgrammeDurationYears] = useState(user.programmeDurationYears?.toString() ?? '');
  const [enrollmentYear, setEnrollmentYear] = useState(user.enrollmentYear?.toString() ?? '');
  const [yearOfStudyOverride, setYearOfStudyOverride] = useState(user.yearOfStudyOverride?.toString() ?? '');
  const [discoverable, setDiscoverable] = useState(user.discoverable ?? false);
  const [showUniversityInSearch, setShowUniversityInSearch] = useState(user.showUniversityInSearch ?? true);
  const [showYearInSearch, setShowYearInSearch] = useState(user.showYearInSearch ?? true);
  const [openToMessages, setOpenToMessages] = useState(user.openToMessages ?? false);
  const [openToMentoring, setOpenToMentoring] = useState(user.openToMentoring ?? false);
  const [title, setTitle] = useState(user.title ?? '');
  const [department, setDepartment] = useState(user.department ?? '');
  const [profileLanguages, setProfileLanguages] = useState(user.languages ?? []);
  const [profileSocialNetworks, setProfileSocialNetworks] = useState<SocialNetworks>(user.socialNetworks ?? {});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [requestGold, setRequestGold] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<VerificationMethod>('identity_document');
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [eduEmail, setEduEmail] = useState('');
  const [verificationErrors, setVerificationErrors] = useState<GoldVerificationErrors>({});
  const [requestError, setRequestError] = useState('');
  const [requestSaving, setRequestSaving] = useState(false);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const availableInterests = [...new Set([...interestOptions, ...selectedInterests])];
  const availableMajors = [...new Set([...majorOptions, ...(major ? [major] : [])])];
  const graduationYears = [...new Set([
    ...Array.from({ length: new Date().getFullYear() + 13 - 2000 }, (_, index) => String(2000 + index)),
    ...(graduationYear ? [graduationYear] : []),
  ])].sort((a, b) => Number(a) - Number(b));

  const toggleInterest = (interest: string) => {
    setSelectedInterests((selected) => selected.includes(interest)
      ? selected.filter((item) => item !== interest)
      : selected.length < 30 ? [...selected, interest] : selected);
  };

  const submitGoldVerification = async () => {
    if (requestSaving || !requestGold) return;
    const role = user.role === 'faculty' ? 'faculty' : 'scholar';
    const nextErrors = validateGoldVerification({
      role,
      requestGold: true,
      method: verificationMethod,
      eduEmail,
      document: identityDocument,
    });
    setVerificationErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setRequestSaving(true);
    setRequestError('');
    try {
      const encodedDocument = verificationMethod === 'identity_document' && identityDocument
        ? await readIdentityDocument(identityDocument)
        : undefined;
      const result = await saveProfile({
        requestGoldVerification: true,
        verificationMethod,
        ...(verificationMethod === 'edu_email' ? { eduEmail: eduEmail.trim().toLowerCase() } : {}),
        ...(encodedDocument && identityDocument ? {
          identityDocument: {
            type: role === 'faculty' ? 'work_card' : 'student_card',
            mimeType: identityDocument.type,
            base64: encodedDocument,
          },
        } : {}),
      });
      if (!result.ok || !result.user) {
        setRequestError(result.error ?? tr('Unable to submit your Gold verification request. Please try again.'));
        return;
      }
      setAuthenticatedUser(result.user);
      setRequestSubmitted(true);
      showToast(tr('Gold verification request submitted successfully'));
    } catch {
      setRequestError(tr('Unable to reach the profile service. Please try again.'));
    } finally {
      setRequestSaving(false);
    }
  };

  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError(tr('Choose a JPG, PNG, or WebP image no larger than 5 MB.'));
      return;
    }
    try {
      setPhoto(await readImage(file));
      setError('');
    } catch {
      setError(tr('Unable to read the selected image. Please try another one.'));
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const result = await saveProfile({
          name,
          photo,
          biography,
          interests: selectedInterests,
          location,
          university,
          ...(user.role === 'prospective' ? { dreamUniversityId: universityOptionId(university) || null } : {}),
          major,
          graduationYear: graduationYear ? Number(graduationYear) : null,
          expectedGraduationYear: graduationYear ? Number(graduationYear) : null,
          degreeLevel,
          programmeDurationYears: programmeDurationYears ? Number(programmeDurationYears) : null,
          enrollmentYear: enrollmentYear ? Number(enrollmentYear) : null,
          yearOfStudyOverride: yearOfStudyOverride ? Number(yearOfStudyOverride) : null,
          discoverable,
          showUniversityInSearch,
          showYearInSearch,
          openToMessages,
          openToMentoring,
          title,
          department,
          languages: profileLanguages,
          socialNetworks: profileSocialNetworks,
      });
      if (!result.ok || !result.user) {
        setError(result.error ?? tr('Unable to save your profile. Please try again.'));
        return;
      }
      setAuthenticatedUser({ ...result.user, socialNetworks: profileSocialNetworks });
      onClose();
    } catch {
      setError(tr('Unable to reach the profile service. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-primary/50 p-4" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-float sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-secondary">{tr('Account details')}</p>
            <h2 id="edit-profile-title" className="mt-1 font-headline text-2xl font-semibold text-primary">{tr('Edit your profile')}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" aria-label={tr('Close profile editor')}><Icon name="close" /></button>
        </div>
        <form onSubmit={(event) => void save(event)} className="mt-6 space-y-4">
          <div className="flex items-center gap-4">
            <Avatar src={photo || undefined} name={name} size={72} rounded="rounded-full" profileFrame={canUseProfileFrames(user) ? profileFrame : undefined} />
            <div className="flex flex-wrap gap-2">
              <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void choosePhoto(event)} className="sr-only" aria-label={tr('Choose profile picture')} />
              <button type="button" onClick={() => photoInput.current?.click()} className="btn-outline !h-9 !px-3 text-sm">{photo ? tr('Change photo') : tr('Add photo')}</button>
              <button
                type="button"
                onClick={() => canUseProfileFrames(user) ? setFramesOpen(true) : navigate('/subscription?source=profile')}
                className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-gold/40 bg-gold-container/40 px-3 text-sm font-semibold text-primary transition hover:bg-gold-container/70"
              >
                <Icon name="auto_awesome" className="text-gold" /> {tr('Frames')}
                <span className="inline-flex items-center gap-0.5 rounded-full bg-gold-container px-1.5 py-0.5 text-[9px] font-bold text-gold"><Icon name="workspace_premium" className="!text-[12px]" />{tr('Premium')}</span>
              </button>
              {photo && <button type="button" onClick={() => setPhoto('')} className="btn-ghost !h-9 !px-3 text-sm">{tr('Remove')}</button>}
            </div>
          </div>
          <label className="block text-sm font-semibold">{tr('Name')}<input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="input mt-1.5" /></label>
          <label className="block text-sm font-semibold">{tr('Biography')}<textarea maxLength={5000} value={biography} onChange={(event) => setBiography(event.target.value)} rows={5} className="input mt-1.5 resize-y" placeholder={tr('Tell the community a little about yourself.')} /></label>
          <div>
            <span className="block text-sm font-semibold">{tr('Interests')}</span>
            <button
              type="button"
              aria-expanded={interestsOpen}
              aria-controls="profile-interest-options"
              onClick={() => setInterestsOpen((open) => !open)}
              className="input mt-1.5 flex min-h-11 items-center justify-between gap-3 text-left"
            >
              <span className={selectedInterests.length ? 'text-on-surface' : 'text-on-surface-variant'}>
                {selectedInterests.length
                  ? `${tr('{p0} selected', { p0: selectedInterests.length })}: ${selectedInterests.slice(0, 3).map((interest) => tr(interest)).join(', ')}${selectedInterests.length > 3 ? '…' : ''}`
                  : tr('Choose your interests')}
              </span>
              <Icon name={interestsOpen ? 'expand_less' : 'expand_more'} className="shrink-0 text-on-surface-variant" />
            </button>
            {interestsOpen && (
              <div id="profile-interest-options" className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-outline-variant/70 bg-white p-2 shadow-header">
                <ul aria-label={tr('Choose interests')} className="grid gap-1 sm:grid-cols-2">
                  {availableInterests.map((interest) => {
                    const selected = selectedInterests.includes(interest);
                    return (
                      <li key={interest}>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleInterest(interest)}
                          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${selected ? 'bg-secondary-fixed text-secondary' : 'text-on-surface hover:bg-surface-container-low'}`}
                        >
                          <span className="flex min-w-0 flex-1 items-center justify-center gap-[7px]">
                            <span aria-hidden="true" className="shrink-0 leading-none">{interestEmojis[interest] ?? defaultInterestEmoji}</span>
                            <span className="min-w-0 w-fit max-w-full text-center [text-wrap:balance]">{tr(interest)}</span>
                          </span>
                          {selected && <Icon name="check" className="!text-sm" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="px-2.5 pt-2 text-[11px] text-on-surface-variant">{tr('{p0} selected (up to 30)', { p0: selectedInterests.length })}</p>
              </div>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SearchableSelect label={user.role === 'prospective' ? tr('Dream university') : tr('University')} value={university} onChange={setUniversity} options={universities} optional={user.role === 'prospective'} />
            <SearchableSelect label={tr('Major / subject')} value={major} onChange={setMajor} options={availableMajors} optional={user.role === 'prospective'} />
            <SearchableSelect label={tr('Expected graduation year')} value={graduationYear} onChange={setGraduationYear} options={graduationYears} optional />
            <SearchableSelect
              label={tr('Degree level')}
              value={{ bachelors: "Bachelor's", masters: "Master's", phd: 'PhD', other: 'Other' }[degreeLevel]}
              onChange={(value) => {
                const next = ({ "Bachelor's": 'bachelors', "Master's": 'masters', PhD: 'phd', Other: 'other' } as Record<string, typeof degreeLevel>)[value];
                if (next) setDegreeLevel(next);
              }}
              options={["Bachelor's", "Master's", 'PhD', 'Other']}
            />
            <SearchableSelect
              label={tr('Programme length')}
              value={programmeDurationYears ? `${programmeDurationYears} ${programmeDurationYears === '1' ? 'year' : 'years'}` : ''}
              onChange={(value) => setProgrammeDurationYears(value.split(' ')[0])}
              options={Array.from({ length: 12 }, (_, index) => `${index + 1} ${index === 0 ? 'year' : 'years'}`)}
              optional
            />
            <SearchableSelect label={tr('Enrollment year')} value={enrollmentYear} onChange={setEnrollmentYear} options={Array.from({ length: 42 }, (_, index) => String(new Date().getFullYear() - index + 1))} optional />
            <div>
              <SearchableSelect
                label={tr('Year of study (manual override)')}
                value={yearOfStudyOverride ? `Year ${yearOfStudyOverride}` : ''}
                onChange={(value) => setYearOfStudyOverride(value.replace('Year ', ''))}
                options={Array.from({ length: 12 }, (_, index) => `Year ${index + 1}`)}
                optional
              />
              <span className="mt-1 block text-xs font-normal text-on-surface-variant">{tr('Calculated from your enrollment year using an academic year that starts in September.')}</span>
            </div>
            {user.role === 'faculty' && <>
              <label className="block text-sm font-semibold">{tr('Title')}<input maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} className="input mt-1.5" placeholder={tr('e.g. Associate Professor')} /></label>
              <label className="block text-sm font-semibold">{tr('Department')}<input maxLength={120} value={department} onChange={(event) => setDepartment(event.target.value)} className="input mt-1.5" /></label>
            </>}
            <label className="block text-sm font-semibold">{tr('Location')}<input maxLength={200} value={location} onChange={(event) => setLocation(event.target.value)} className="input mt-1.5" placeholder={tr('City, region')} /></label>
            <label className="block text-sm font-semibold">{tr('Email address')}<input readOnly value={user.email} className="input mt-1.5 bg-surface-container-low text-on-surface-variant" /></label>
          </div>
          <fieldset className="rounded-xl border border-outline-variant/70 p-4">
            <legend className="px-1 text-sm font-semibold">{tr('People search privacy')}</legend>
            <div className="space-y-3 text-sm">
              <label className="flex items-start gap-2"><input type="checkbox" checked={discoverable} onChange={(event) => setDiscoverable(event.target.checked)} className="mt-1 accent-secondary" /><span><span className="font-semibold">{tr('Show me in Find students search')}</span><span className="block text-xs text-on-surface-variant">{tr('Only public profile details are shared. This is off until you opt in.')}</span></span></label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={showUniversityInSearch} onChange={(event) => setShowUniversityInSearch(event.target.checked)} className="accent-secondary" />{tr('Show my university in search')}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={showYearInSearch} onChange={(event) => setShowYearInSearch(event.target.checked)} className="accent-secondary" />{tr('Show my study year in search')}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={openToMessages} onChange={(event) => setOpenToMessages(event.target.checked)} className="accent-secondary" />{tr('Open to messages')}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={openToMentoring} onChange={(event) => setOpenToMentoring(event.target.checked)} className="accent-secondary" />{tr('Open to mentoring')}</label>
            </div>
            <fieldset className="mt-4 border-t border-outline-variant/50 pt-3">
              <legend className="text-sm font-semibold">{tr('Languages spoken')}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {['Azerbaijani', 'English', 'Turkish', 'Russian', 'Arabic', 'French', 'German', 'Spanish'].map((language) => (
                  <label key={language} className="flex items-center gap-1.5 rounded-full border border-outline-variant bg-white px-2.5 py-1 text-xs">
                    <input type="checkbox" checked={profileLanguages.includes(language)} onChange={(event) => setProfileLanguages((current) => event.target.checked ? [...current, language] : current.filter((value) => value !== language))} className="accent-secondary" />
                    {tr(language)}
                  </label>
                ))}
              </div>
            </fieldset>
          </fieldset>
          {user.role !== 'prospective' && (
            <section aria-label={tr('Gold verification')} className="space-y-3 border-t border-outline-variant/50 pt-4">
              <h3 className="font-headline text-lg font-semibold text-primary">{tr('Gold verification')}</h3>
              {user.verificationStatus === 'verified' ? (
                <VerificationBadge verification="gold" label={tr('Gold Verified')} />
              ) : user.verificationStatus === 'pending' ? (
                <div role="status" className="rounded-xl bg-surface-container-low px-3.5 py-3 text-sm font-medium text-on-surface">
                  {requestSubmitted ? tr('Your request was submitted successfully. Verification request pending.') : tr('Verification request pending')}
                </div>
              ) : (
                <>
                  {user.verificationStatus === 'rejected' && (
                    <p role="status" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
                      {tr('Your Gold verification request was rejected. You may submit a new request.')}
                    </p>
                  )}
                  <GoldVerificationSection
                    role={user.role === 'faculty' ? 'faculty' : 'scholar'}
                    requestGold={requestGold}
                    setRequestGold={setRequestGold}
                    method={verificationMethod}
                    setMethod={setVerificationMethod}
                    document={identityDocument}
                    setDocument={setIdentityDocument}
                    eduEmail={eduEmail}
                    setEduEmail={setEduEmail}
                    errors={verificationErrors}
                    setErrors={setVerificationErrors}
                    disabled={requestSaving}
                  />
                  {requestError && <p role="alert" className="text-sm font-medium text-error">{requestError}</p>}
                  {requestGold && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={requestSaving}
                        onClick={() => void submitGoldVerification()}
                        className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {requestSaving ? tr('Submitting…') : tr('Request Gold Verification')}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
          <div className="flex justify-end">
            <button type="button" onClick={() => navigate('/change-role')} className="btn-outline border-secondary text-secondary hover:bg-secondary-fixed">
                  <Icon name="manage_accounts" />
                  {tr('Change my role')}
            </button>
          </div>
          <section className="border-t border-outline-variant/50 pt-5">
            <h3 className="font-headline text-lg font-semibold text-primary">{tr('Social Networks')}</h3>
            <p className="mt-1 text-sm text-on-surface-variant">{tr('Add links where people can connect with you.')}</p>
            <SocialNetworksEditor values={profileSocialNetworks} onChange={setProfileSocialNetworks} />
          </section>
          {error && <p role="alert" className="text-sm font-medium text-error">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-outline-variant/50 pt-4">
            <button type="button" onClick={onClose} className="btn-ghost">{tr('Cancel')}</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? tr('Saving…') : tr('Save changes')} <Icon name="check" /></button>
          </div>
        </form>
      </section>
      {framesOpen && <ProfileFramesPicker
        user={user}
        photo={photo}
        name={name}
        selectedFrame={profileFrame}
        onClose={() => setFramesOpen(false)}
        onSaved={setProfileFrame}
      />}
    </div>
  );
}

export default function OwnProfilePage() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useApp((state) => state.user);
  const authChecked = useApp((state) => state.authChecked);
  const feedPosts = useApp((state) => state.posts);
  const showToast = useApp((state) => state.showToast);
  const setAuthenticatedUser = useApp((state) => state.setAuthenticatedUser);
  const [ownPosts, setOwnPosts] = useState<Post[]>([]);
  const [recommendations, setRecommendations] = useState<{ person: Person; sharedInterests: string[] }[]>([]);
  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    fetchFeed({ authorId: user.id }).then((page) => { if (active) setOwnPosts(page.items); }).catch(() => undefined);
    return () => { active = false; };
  }, [user?.id, feedPosts.length]);
  useEffect(() => {
    if (!user?.interests.length) {
      setRecommendations([]);
      return;
    }
    const controller = new AbortController();
    searchPeople({
      roles: [], universities: [], majors: [], years: [], levels: [], interests: user.interests.slice(0, 30),
      query: '', sort: 'best-match', location: '', graduationYears: [], intakeYears: [], languages: [],
      openToMessages: false, openToMentoring: false, verifiedOnly: false,
    }, user.id, controller.signal)
      .then((result) => setRecommendations(result.items.slice(0, 3).map((item) => ({
        person: {
          id: item.id,
          name: item.name,
          subtitle: [item.major, item.universityShortName].filter(Boolean).join(' · ') || tr('Academix community member'),
          verification: item.verified ? 'edu' : item.role === 'prospective' ? 'prospective' : 'unverified',
          ...(item.avatar ? { avatar: item.avatar } : {}),
          ...(item.profileFrame ? { profileFrame: item.profileFrame } : {}),
        },
        sharedInterests: item.sharedInterests,
      }))))
      .catch(() => undefined);
    return () => controller.abort();
  }, [user?.id, user?.interests]);
  const subscriptionDetails = useSubscriptionStore((state) => state.details);
  const subscriptionUserId = useSubscriptionStore((state) => state.userId);
  const canCustomize = user?.plan !== 'free' && ['active', 'trialing', 'past_due'].includes(user?.planStatus ?? '');
  const savedBannerBackground = user?.bannerBackground ?? 'academix';
  const savedBannerImage = user?.bannerImage ?? '';
  const savedImagePosition = user?.bannerImagePosition ?? '50% 50%';
  const savedImageZoom = user?.bannerImageZoom ?? 1;
  const [editing, setEditing] = useState(() => searchParams.get('edit') === 'true');
  const [backgroundPickerOpen, setBackgroundPickerOpen] = useState(false);
  const [backgroundSaving, setBackgroundSaving] = useState(false);
  const [backgroundError, setBackgroundError] = useState('');
  const [bannerBackground, setBannerBackground] = useState<ProfileBannerBackground>(savedBannerBackground);
  const [bannerImage, setBannerImage] = useState(savedBannerImage);
  const [imagePosition, setImagePosition] = useState(() => imageCropPosition(savedImagePosition));
  const [imageZoom, setImageZoom] = useState(savedImageZoom);
  const [outgoingBannerBackground, setOutgoingBannerBackground] = useState<{ background: ProfileBannerBackground; fading: boolean } | null>(null);
  const previousBannerBackground = useRef(bannerBackground);
  const desktopPickerRef = useRef<HTMLDivElement>(null);
  const [requestedProfiles, setRequestedProfiles] = useState<string[]>([]);

  useEffect(() => {
    setEditing(searchParams.get('edit') === 'true');
  }, [searchParams]);

  const closeEditor = () => {
    setEditing(false);
    if (searchParams.has('edit')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('edit');
      setSearchParams(nextParams, { replace: true });
    }
  };

  useEffect(() => {
    setBannerBackground(savedBannerBackground);
    setBannerImage(savedBannerImage);
    setImagePosition(imageCropPosition(savedImagePosition));
    setImageZoom(savedImageZoom);
  }, [savedBannerBackground, savedBannerImage, savedImagePosition, savedImageZoom]);

  useLayoutEffect(() => {
    if (previousBannerBackground.current === bannerBackground) return;
    const previous = previousBannerBackground.current;
    previousBannerBackground.current = bannerBackground;
    setOutgoingBannerBackground({ background: previous, fading: false });
    const frame = window.requestAnimationFrame(() => {
      setOutgoingBannerBackground((current) => current && { ...current, fading: true });
    });
    const timeout = window.setTimeout(() => setOutgoingBannerBackground(null), 350);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [bannerBackground]);

  const cancelBannerBackground = () => {
    if (backgroundSaving) return;
    setBannerBackground(savedBannerBackground);
    setBannerImage(savedBannerImage);
    setImagePosition(imageCropPosition(savedImagePosition));
    setImageZoom(savedImageZoom);
    setBackgroundError('');
    setBackgroundPickerOpen(false);
  };

  useEffect(() => {
    if (!backgroundPickerOpen || backgroundSaving) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBannerBackground(savedBannerBackground);
        setBannerImage(savedBannerImage);
        setImagePosition(imageCropPosition(savedImagePosition));
        setImageZoom(savedImageZoom);
        setBackgroundError('');
        setBackgroundPickerOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [backgroundPickerOpen, backgroundSaving, savedBannerBackground, savedBannerImage, savedImagePosition, savedImageZoom]);

  useEffect(() => {
    if (!backgroundPickerOpen || backgroundSaving) return;
    const cancelOnOutsideClick = (event: PointerEvent) => {
      if (!window.matchMedia('(min-width: 640px)').matches) return;
      if (event.target instanceof Node && desktopPickerRef.current?.contains(event.target)) return;
      setBannerBackground(savedBannerBackground);
      setBannerImage(savedBannerImage);
      setImagePosition(imageCropPosition(savedImagePosition));
      setImageZoom(savedImageZoom);
      setBackgroundError('');
      setBackgroundPickerOpen(false);
    };
    document.addEventListener('pointerdown', cancelOnOutsideClick);
    return () => document.removeEventListener('pointerdown', cancelOnOutsideClick);
  }, [backgroundPickerOpen, backgroundSaving, savedBannerBackground, savedBannerImage, savedImagePosition, savedImageZoom]);

  const saveBannerBackground = async () => {
    const positionValue = `${Math.round(imagePosition.x)}% ${Math.round(imagePosition.y)}%`;
    if (!user || backgroundSaving || (
      bannerBackground === savedBannerBackground &&
      bannerImage === savedBannerImage &&
      positionValue === savedImagePosition &&
      imageZoom === savedImageZoom
    )) return;
    setBackgroundSaving(true);
    setBackgroundError('');
    try {
      const result = await saveProfile({
        bannerBackground,
        bannerImage: bannerImage || null,
        bannerImagePosition: bannerImage ? positionValue : null,
        bannerImageZoom: bannerImage ? imageZoom : null,
      });
      if (!result.ok || !result.user) {
        setBackgroundError(result.error ?? tr('Unable to save your banner background. Please try again.'));
        return;
      }
      setAuthenticatedUser(result.user);
      setBackgroundPickerOpen(false);
      showToast(tr('Background updated'), 'check');
    } catch {
      setBackgroundError(tr('Unable to reach the profile service. Please try again.'));
    } finally {
      setBackgroundSaving(false);
    }
  };

  const chooseBannerBackground = (background: ProfileBannerBackground) => {
    setBannerBackground(background);
    setBannerImage('');
    setImagePosition({ x: 50, y: 50 });
    setImageZoom(1);
    setBackgroundError('');
  };

  const chooseBannerImage = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setBackgroundError(tr('Unsupported format. Please upload a JPG, PNG or WebP image.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBackgroundError(tr('File is too large. Maximum size is 5 MB.'));
      return;
    }
    try {
      const imageData = await readImage(file);
      const { width, height } = await getImageDimensions(imageData);
      if (width < 1200 || height < 400) {
        setBackgroundError(tr('Image is too small. Minimum size is 1200 x 400 px. Your image is {p0} x {p1} px.', { p0: width, p1: height }));
        return;
      }
      setBannerImage(imageData);
      setImagePosition({ x: 50, y: 50 });
      setImageZoom(1);
      setBackgroundError('');
    } catch {
      setBackgroundError(tr('Unable to read the selected banner image. Please try another one.'));
    }
  };

  const removeBannerImage = () => {
    setBannerImage('');
    setImagePosition({ x: 50, y: 50 });
    setImageZoom(1);
    setBackgroundError('');
  };

  const authoredPosts = ownPosts;

  if (!authChecked) return <div role="status" className="card mx-auto max-w-3xl p-8 text-center text-on-surface-variant">{t('ownProfile.loadingYourProfile', 'Loading your profile…')}</div>;
  if (!user) return <Navigate to="/auth?mode=create" replace />;
  const userDisplayName = displayName(user.name, user.email);

  const verification = user.verificationStatus === 'verified' ? 'gold' : user.role === 'prospective' ? 'prospective' : 'unverified';
  return (
    <>
      <div className="mx-auto grid max-w-5xl items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <div className="space-y-5">
          <section className="card relative">
            <div
              className="relative h-36 overflow-hidden rounded-t-xl sm:h-48"
            >
              <div aria-hidden="true" className="absolute inset-0" style={bannerBackgroundStyle(bannerBackground)} />
              {bannerImage && (
                <img
                  src={bannerImage}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 h-full w-full select-none object-cover transition-transform duration-300"
                  style={{
                    objectPosition: `${imagePosition.x}% ${imagePosition.y}%`,
                    transform: `scale(${imageZoom})`,
                  }}
                />
              )}
              {outgoingBannerBackground && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 transition-opacity duration-300 ease-in-out ${outgoingBannerBackground.fading ? 'opacity-0' : 'opacity-100'}`}
                  style={bannerBackgroundStyle(outgoingBannerBackground.background)}
                />
              )}
              <div className="absolute -right-8 -top-20 h-64 w-64 rounded-full border-[28px] border-white/10" />
              <div className="absolute right-24 top-10 h-32 w-32 rounded-full bg-white/10 blur-sm" />
              <div className="absolute bottom-0 left-0 h-12 w-full bg-gradient-to-t from-primary/20 to-transparent" />
              <button
                type="button"
                title={canCustomize ? tr('Change background') : tr('Upgrade to customize your profile')}
                aria-label={canCustomize ? tr('Change background') : tr('Upgrade to customize your profile')}
                aria-expanded={backgroundPickerOpen}
                onClick={() => {
                  if (!canCustomize) {
                    navigate('/subscription');
                    return;
                  }
                  if (!backgroundPickerOpen) {
                    setBannerBackground(savedBannerBackground);
                    setBannerImage(savedBannerImage);
                    setImagePosition(imageCropPosition(savedImagePosition));
                    setImageZoom(savedImageZoom);
                  }
                  setBackgroundError('');
                  setBackgroundPickerOpen(true);
                }}
                className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white shadow-sm backdrop-blur-md transition duration-200 hover:scale-105 hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Icon name={canCustomize ? 'palette' : 'lock'} className="!text-[19px]" />
              </button>
            </div>
            {backgroundPickerOpen && (
              <>
                <div
                  className="fixed inset-0 z-40 flex items-center justify-center bg-primary/40 p-4 sm:hidden"
                  role="presentation"
                  onClick={cancelBannerBackground}
                >
                  <div onClick={(event) => event.stopPropagation()}>
                    <BackgroundPickerPanel
                      selected={bannerBackground}
                      selectedImage={bannerImage}
                      imagePosition={imagePosition}
                      imageZoom={imageZoom}
                      disabled={backgroundSaving}
                      hasChanges={
                        bannerBackground !== savedBannerBackground ||
                        bannerImage !== savedBannerImage ||
                        `${Math.round(imagePosition.x)}% ${Math.round(imagePosition.y)}%` !== savedImagePosition ||
                        imageZoom !== savedImageZoom
                      }
                      error={backgroundError}
                      modal
                      onSelect={chooseBannerBackground}
                      onUpload={(file) => void chooseBannerImage(file)}
                      onRemoveImage={removeBannerImage}
                      onImagePositionChange={setImagePosition}
                      onImageZoomChange={setImageZoom}
                      onReset={() => chooseBannerBackground('academix')}
                      onSave={() => void saveBannerBackground()}
                      onClose={cancelBannerBackground}
                    />
                  </div>
                </div>
                <div ref={desktopPickerRef} className="absolute right-4 top-14 z-40 hidden w-80 sm:block">
                  <BackgroundPickerPanel
                    selected={bannerBackground}
                    selectedImage={bannerImage}
                    imagePosition={imagePosition}
                    imageZoom={imageZoom}
                    disabled={backgroundSaving}
                    hasChanges={
                      bannerBackground !== savedBannerBackground ||
                      bannerImage !== savedBannerImage ||
                      `${Math.round(imagePosition.x)}% ${Math.round(imagePosition.y)}%` !== savedImagePosition ||
                      imageZoom !== savedImageZoom
                    }
                    error={backgroundError}
                    onSelect={chooseBannerBackground}
                    onUpload={(file) => void chooseBannerImage(file)}
                    onRemoveImage={removeBannerImage}
                    onImagePositionChange={setImagePosition}
                    onImageZoomChange={setImageZoom}
                    onReset={() => chooseBannerBackground('academix')}
                    onSave={() => void saveBannerBackground()}
                    onClose={cancelBannerBackground}
                  />
                </div>
              </>
            )}
            <div className="px-5 pb-5 sm:px-8 sm:pb-7">
              <div className="-mt-12 flex flex-wrap items-end justify-between gap-4 sm:-mt-14">
                <Avatar src={user.photo || undefined} name={userDisplayName} size={112} rounded="rounded-2xl ring-4 ring-white shadow-float" profileFrame={canUseProfileFrames(user) ? user.profileFrame : undefined} />
                <div className="flex w-full gap-2 sm:w-auto">
                  <button type="button" onClick={() => setEditing(true)} className="btn-primary flex-1 sm:flex-none"><Icon name="edit" /> {t('ownProfile.editProfile', 'Edit profile')}</button>
                </div>
              </div>
              <div className="mt-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h1 className="font-headline text-2xl font-semibold text-primary sm:text-3xl">{userDisplayName}</h1>
                    <Tag tone="blue">{t('ownProfile.yourProfile', 'Your profile')}</Tag>
                    {subscriptionUserId === user.id && <SubscriptionPlanBadge planId={subscriptionDetails?.planId ?? ''} />}
                  </div>
                  <SubscriptionButton user={user} />
                </div>
                <p className="mt-1 text-sm text-on-surface-variant sm:text-base">
                  {educationFor(user) || tr('Academix community member')}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-on-surface-variant">
                  <span className="inline-flex items-center gap-1.5"><Icon name="mail" className="!text-[17px]" />{user.email}</span>
                  <span className="hidden text-outline-variant sm:inline">•</span>
                  <span className="inline-flex items-center gap-1.5"><Icon name="location_on" className="!text-[17px]" />{user.location || tr('Academic network')}</span>
                  <span className="hidden text-outline-variant sm:inline">•</span>
                  <span>{user.role === 'mentor' ? tr('Mentor') : user.role === 'faculty' ? tr('Faculty') : user.role === 'prospective' ? tr('Prospective student') : tr('Student / scholar')}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <VerificationBadge verification={verification} />
                  {user.verificationStatus === 'pending' && <Tag tone="neutral">{t('ownProfile.verificationRequestPending', 'Verification request pending')}</Tag>}
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-outline-variant/50 pt-4 text-sm text-on-surface-variant">
                <Icon name="dynamic_feed" className="text-secondary" />
                <span><strong className="text-primary">{authoredPosts.length}</strong> {authoredPosts.length === 1 ? tr('public post') : tr('public posts')}</span>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-xl font-semibold text-primary">{t('ownProfile.about', 'About')}</h2>
              <SocialNetworksProfileControl values={user.socialNetworks} />
            </div>
            {user.biography ? <RichText text={user.biography} className="mt-3 whitespace-pre-line text-sm leading-relaxed text-on-surface-variant" /> : (
              <div className="mt-3 rounded-xl bg-surface-container-low p-4 text-sm text-on-surface-variant">
                {tr('Add a biography to introduce yourself to the academic community.')}
                <button type="button" onClick={() => setEditing(true)} className="ml-1 font-semibold text-secondary hover:underline">{t('ownProfile.completeYourProfile', 'Complete your profile')}</button>
              </div>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
              <div>
                <h2 className="font-headline text-xl font-semibold text-primary">{t('ownProfile.activity', 'Activity')}</h2>
                <p className="mt-1 text-sm text-on-surface-variant">{t('ownProfile.postsSharedWithTheAcademix', 'Posts shared with the Academix community')}</p>
              </div>
              <Tag tone="blue">{authoredPosts.length} {authoredPosts.length === 1 ? 'post' : 'posts'}</Tag>
            </div>
            <div className="mt-4 space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
              {authoredPosts.length ? authoredPosts.map((post) => <PostCard key={post.id} post={post} interactive={false} />) : (
                <div className="rounded-xl bg-surface-container-low p-6 text-center">
                  <Icon name="edit_note" className="text-secondary" />
                  <p className="mt-2 text-sm text-on-surface-variant">{t('ownProfile.noPublicPostsYet', 'No public posts yet.')}</p>
                  <Link to="/compose" className="mt-2 inline-flex text-sm font-semibold text-secondary hover:underline">{t('ownProfile.shareYourFirstPost', 'Share your first post')}</Link>
                </div>
              )}
            </div>
          </section>
          <ExperienceSection ownerId={user.id} canEdit />
          <EducationSection ownerId={user.id} canEdit />
          <AchievementSection ownerId={user.id} canEdit />
          <VolunteeringSection ownerId={user.id} canEdit />
        </div>

        <aside className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h2 className="font-headline text-lg font-semibold text-primary">{t('ownProfile.peopleYouMayBeInterested', 'People you may be interested in')}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{t('ownProfile.suggestedBasedOnSharedAcademic', 'Suggested based on shared academic interests')}</p>
            <div className="mt-4 divide-y divide-outline-variant/50">
              {recommendations.length ? recommendations.map(({ person, sharedInterests }) => {
                const requested = requestedProfiles.includes(person.id);
                return (
                  <div key={person.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      <Link to={`/people/${person.id}`} aria-label={tr("View {p0}'s profile", { p0: person.name })}>
                        <Avatar src={person.avatar} name={person.name} size={44} rounded="rounded-full" profileFrame={person.profileFrame} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link to={`/people/${person.id}`} className="font-semibold text-primary hover:text-secondary hover:underline">{person.name}</Link>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-on-surface-variant">{trParts(person.subtitle)}</p>
                        <p className="mt-1 text-xs font-medium text-secondary">{tr('Shares {p0}', { p0: sharedInterests.join(', ') })}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={requested}
                      onClick={() => {
                        setRequestedProfiles((current) => [...current, person.id]);
                        sendConnectionRequest(person.id, '')
                          .then(() => showToast(tr('Connection request sent to {p0}', { p0: person.name }), 'person_add'))
                          .catch((reason) => {
                            setRequestedProfiles((current) => current.filter((id) => id !== person.id));
                            showToast(errorMessage(reason, tr('Unable to send the connection request.')), 'error');
                          });
                      }}
                      className="mt-3 inline-flex items-center gap-1 rounded-full border border-secondary px-3 py-1 text-xs font-semibold text-secondary transition hover:bg-secondary-fixed disabled:cursor-default disabled:opacity-70"
                    >
                      <Icon name={requested ? 'check' : 'person_add'} className="!text-[15px]" />
                      {requested ? tr('Request sent') : tr('Connect')}
                    </button>
                  </div>
                );
              }) : <p className="py-4 text-sm text-on-surface-variant">{t('ownProfile.addInterestsToSeePeople', 'Add interests to see people with shared academic interests.')}</p>}
            </div>
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="font-headline text-lg font-semibold text-primary">{t('ownProfile.interests', 'Interests')}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{t('ownProfile.topicsYouAreExploring', 'Topics you are exploring')}</p>
            {user.interests.length ? (
              <div className="mt-4 flex flex-wrap gap-2">{user.interests.map((interest) => <Tag key={interest} tone="blue">{tr(interest)}</Tag>)}</div>
            ) : (
              <p className="mt-4 rounded-xl bg-surface-container-low p-3 text-sm text-on-surface-variant">{t('ownProfile.noInterestsAddedYet', 'No interests added yet.')} <button type="button" onClick={() => setEditing(true)} className="font-semibold text-secondary hover:underline">{t('ownProfile.addInterests', 'Add interests')}</button></p>
            )}
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="font-headline text-lg font-semibold text-primary">{t('ownProfile.profileDetails', 'Profile details')}</h2>
            <dl className="mt-4 space-y-4">
              <div className="flex gap-3">
                <Icon name="school" className="text-secondary" />
                <div><dt className="text-xs text-on-surface-variant">{t('ownProfile.education', 'Education')}</dt><dd className="mt-0.5 text-sm font-medium text-primary">{educationFor(user) || tr('Not specified')}</dd></div>
              </div>
              <div className="flex gap-3">
                <Icon name="verified_user" className="text-secondary" />
                <div><dt className="text-xs text-on-surface-variant">{t('ownProfile.accountStatus', 'Account status')}</dt><dd className="mt-0.5 text-sm font-medium text-primary">{user.verificationStatus === 'pending' ? tr('Verification request pending') : user.verificationStatus === 'verified' ? tr('Gold Verified') : user.verificationStatus === 'rejected' ? tr('Gold verification request rejected') : tr('Unverified account')}</dd></div>
              </div>
            </dl>
          </section>
          <p className="px-2 text-xs leading-relaxed text-on-surface-variant">{t('ownProfile.academixProfilesHelpStudentsAnd', 'Academix profiles help students and educators find people with shared academic interests.')}</p>
        </aside>
      </div>
      {editing && <ProfileEditor user={user} onClose={closeEditor} />}
    </>
  );
}
