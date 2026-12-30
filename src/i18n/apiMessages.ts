import id from './locales/id';
import en from './locales/en';
import type { Language } from './LanguageContext';

type TranslationKey = keyof typeof id;

const apiMessageKeys: Record<string, TranslationKey> = {
  'Internal server error. Please try again later.': 'api.serverError',
  'Emoticon not found.': 'api.emoticonNotFound',
  'Emoticon name already exists.': 'api.emoticonDuplicate',
  'Emoticon is currently in use and cannot be deleted.': 'api.emoticonInUse',
  'Email already registered.': 'api.emailRegistered',
  'Invalid email or password.': 'api.invalidCredentials',
  'Account uses Google login. Please use Google sign-in.': 'api.googleAccount',
  'If that email is registered, an OTP has been sent.': 'api.otpSentIfRegistered',
  'OTP has been sent to your email.': 'api.otpSent',
  'Invalid or expired OTP.': 'api.invalidOtp',
  'Reset token is invalid or has expired.': 'api.invalidResetToken',
  'Reset token not found or already used.': 'api.resetTokenUsed',
  'Password has been reset successfully.': 'api.passwordReset',
  'Passwords do not match.': 'api.passwordMismatch',
  'Capsule not found.': 'api.capsuleNotFound',
  'Personal capsules cannot be joined.': 'api.personalCapsuleCannotJoin',
  'Personal capsules do not require opening confirmation.': 'api.personalCapsuleNoConfirmation',
  'Secret key is required.': 'api.secretKeyRequired',
  'Access denied. You are not the owner of this personal capsule.': 'api.personalCapsuleOwnerOnly',
  'Invalid capsule password.': 'api.invalidCapsulePassword',
  'You have already joined this capsule.': 'api.alreadyJoined',
  'Successfully joined the capsule.': 'api.joined',
  'Access denied. You are not a member of this capsule.': 'api.notCapsuleMember',
  'Capsule user membership not found or you are not a member.': 'api.membershipNotFound',
  'You can only delete capsules you created.': 'api.capsuleDeleteForbidden',
  'The capsule creator cannot leave. Delete the capsule instead.': 'api.creatorCannotLeave',
  'Capsule is already opened.': 'api.capsuleAlreadyOpen',
  'Invalid secret key.': 'api.invalidSecretKey',
  'description is required when adding initial images.': 'create.imageDescriptionRequired',
  'All members have confirmed their secret keys! Capsule is now fully OPENED 🎉': 'api.confirmedAll',
  'Your confirmation has been recorded. Waiting for other members to confirm.': 'api.confirmedWaiting',
  'Anonymous capsule not found.': 'api.anonymousNotFound',
  'User not found.': 'api.userNotFound',
  'Anonymous capsule unliked successfully.': 'api.anonymousUnliked',
  'Anonymous capsule liked successfully.': 'api.anonymousLiked',
  'Forbidden. You can only delete your own anonymous capsule.': 'api.deleteForbidden',
};

const localizedApiMessages = { id, en };

export function localizeApiMessage(message: string, language: Language): string {
  const capsuleNotReady = message.match(
    /^Capsule cannot be opened yet\. The opening date is (.+)\.$/
  );
  if (capsuleNotReady) {
    const date = new Date(capsuleNotReady[1]);
    return localizedApiMessages[language]['api.capsuleNotReady'].replace(
      '{date}',
      Number.isNaN(date.getTime())
        ? capsuleNotReady[1]
        : date.toLocaleString(language === 'id' ? 'id-ID' : 'en-US')
    );
  }

  const requestFailure = message.match(/^Request failed with status (\d+)$/);
  if (requestFailure) {
    return localizedApiMessages[language]['api.requestFailed'].replace(
      '{status}',
      requestFailure[1]
    );
  }

  const key = apiMessageKeys[message];
  return key ? localizedApiMessages[language][key] : message;
}
