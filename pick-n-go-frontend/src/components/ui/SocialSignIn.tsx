import { SecondaryButton } from "./Button";

/*
 * Google / Apple buttons are shown exactly as designed but are not wired up yet:
 * clicking them does nothing until social sign-in is built on the backend.
 */

const GoogleMark = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
    />
  </svg>
);

const AppleMark = () => (
  <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

export const SocialSignIn = () => (
  <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
    <SecondaryButton leading={<GoogleMark />}>Continue with Google</SecondaryButton>
    <SecondaryButton leading={<AppleMark />}>Continue with Apple</SecondaryButton>
  </div>
);

/** "or … with email" divider. */
export const OrDivider = ({ text }: { text: string }) => (
  <div className="relative flex items-center">
    <div className="flex-grow border-t border-light-outline-variant/60" />
    <span className="mx-3 shrink-0 font-label text-label-sm text-light-on-surface-variant">{text}</span>
    <div className="flex-grow border-t border-light-outline-variant/60" />
  </div>
);
