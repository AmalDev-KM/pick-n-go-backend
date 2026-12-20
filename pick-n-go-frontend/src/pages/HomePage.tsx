import { useState } from "react";
import logo from "../assets/images/pick_n_go_logo_orange.jpg";
import { SecondaryButton } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { Spinner } from "../components/ui/Spinner";
import { useAuth } from "../features/auth/context/authContext";

/**
 * Temporary signed-in landing page. It only proves the session works
 * (GET /api/auth/me + logout) until the real storefront is designed.
 */
export const HomePage = () => {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="w-full border-b border-light-outline-variant/50 bg-light-surface-container-lowest">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-gutter-md px-gutter-md py-3.5 sm:px-gutter-lg">
          <img src={logo} alt="Pick-n-go" className="h-10 w-auto object-contain" />
          <SecondaryButton
            onClick={handleSignOut}
            disabled={signingOut}
            leading={signingOut ? <Spinner /> : <Icon name="logout" className="text-[18px]" />}
            className="py-2 text-label-md"
          >
            Sign out
          </SecondaryButton>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-gutter-md py-gutter-xl">
        <article className="flex w-full max-w-xl flex-col gap-gutter-md rounded-lg border border-light-outline-variant/70 bg-light-surface-container-lowest p-gutter-xl shadow-lg">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-success-container px-3 py-1 font-label text-label-sm text-on-success-container">
            <Icon name="verified" filled className="text-[15px]" />
            Signed in
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface">Welcome, {user?.name}!</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            You&apos;re signed in as <strong className="font-semibold text-light-on-surface">{user?.email}</strong> (
            {user?.userType.name}). The storefront is coming next.
          </p>
        </article>
      </main>
    </div>
  );
};
