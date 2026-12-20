import { Spinner } from "./Spinner";

/** Shown while the app checks whether the user already has a session. */
export const FullPageLoader = () => (
  <div className="flex min-h-screen items-center justify-center text-light-primary" role="status">
    <Spinner className="size-8 border-[3px]" />
    <span className="sr-only">Loading…</span>
  </div>
);
