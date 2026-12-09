import { tr } from '../i18n';
export type GoldRole = 'scholar' | 'faculty';
export type VerificationMethod = 'identity_document' | 'edu_email';
export type GoldVerificationErrors = Record<string, string>;

export interface GoldVerificationInput {
  role: GoldRole;
  requestGold: boolean;
  method: VerificationMethod;
  eduEmail: string;
  document: File | null;
}

export function validateGoldVerification({
  role,
  requestGold,
  method,
  eduEmail,
  document,
}: GoldVerificationInput): GoldVerificationErrors {
  const errors: GoldVerificationErrors = {};
  if (!requestGold) return errors;
  if (method === 'edu_email' && !/^[^@\s]+@[^@\s]+\.edu$/i.test(eduEmail.trim())) {
    errors.eduEmail = tr('Enter a valid .edu email address.');
  }
  if (method === 'identity_document' && !document) {
    errors.document = role === 'faculty' ? tr('Upload a photo of your faculty or work ID.') : tr('Upload a photo of your student card.');
  }
  if (document && (!['image/jpeg', 'image/png'].includes(document.type) || document.size > 5 * 1024 * 1024)) {
    errors.document = tr('Choose a JPG or PNG image no larger than 5 MB.');
  }
  return errors;
}

export function readIdentityDocument(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result.slice(reader.result.indexOf(',') + 1))
      : reject(new Error(tr('Unable to read file')));
    reader.onerror = () => reject(new Error(tr('Unable to read file')));
    reader.readAsDataURL(file);
  });
}
