import type { ReactNode } from "react";
import { Link } from "react-router";
import logo from "../assets/images/pick_n_go_logo_orange.jpg";
import showcase from "../assets/images/marketplace_products_showcase.jpg";
import { Icon } from "../components/ui/Icon";
import { cn } from "../lib/cn";

interface HeaderAction {
  prompt: string;
  label: string;
  to: string;
  icon?: string;
  onClick?: () => void;
}

interface Showcase {
  ariaLabel: string;
  badgeIcon: string;
  badgeText: string;
  stat: string;
  title: string;
  description: string;
  /** Optional content under the description (e.g. interest chips). */
  extra?: ReactNode;
  /** Height classes for the product image. */
  imageClassName?: string;
}

interface AuthLayoutProps {
  headerAction: HeaderAction;
  showcase: Showcase;
  cardAriaLabel: string;
  /** Vertical layout of the card's content. */
  cardJustify?: "between" | "center";
  children: ReactNode;
}

/**
 * Split auth screen from the Stitch designs: brand bar on top, orange marketplace
 * showcase on the left (5/12) and the white form card on the right (7/12).
 */
export const AuthLayout = ({
  headerAction,
  showcase: panel,
  cardAriaLabel,
  cardJustify = "center",
  children,
}: AuthLayoutProps) => (
  <div className="flex min-h-screen flex-col">
    <header className="w-full border-b border-light-outline-variant/50 bg-light-surface-container-lowest">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-gutter-md px-gutter-md py-3.5 sm:px-gutter-lg">
        <Link
          to="/"
          className="inline-flex items-center gap-gutter-sm rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
        >
          <img src={logo} alt="Pick-n-go" className="h-10 w-auto object-contain" />
        </Link>
        <div className="flex items-center gap-gutter-sm">
          <span className="hidden font-body text-body-md text-light-on-surface-variant sm:inline">
            {headerAction.prompt}
          </span>
          <Link
            to={headerAction.to}
            onClick={headerAction.onClick}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2 font-label text-label-md text-light-on-surface transition duration-state-change ease-state-change hover:border-light-primary hover:bg-light-surface-container-low active:scale-[0.98]"
          >
            {headerAction.icon && <Icon name={headerAction.icon} className="text-[16px]" />}
            <span>{headerAction.label}</span>
          </Link>
        </div>
      </div>
    </header>

    <main className="flex flex-1 items-center justify-center px-gutter-md py-gutter-lg sm:px-gutter-lg lg:py-gutter-xl">
      <div className="grid w-full max-w-6xl grid-cols-1 items-stretch gap-gutter-lg lg:grid-cols-12 lg:gap-gutter-xl">
        <section
          aria-label={panel.ariaLabel}
          className="relative flex flex-col justify-between gap-gutter-lg overflow-hidden rounded-lg bg-light-primary p-gutter-lg text-light-on-primary shadow-lg sm:p-gutter-xl lg:col-span-5"
        >
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-light-surface-container-lowest px-3 py-1 font-label text-label-sm text-light-primary shadow-sm">
                <Icon name={panel.badgeIcon} filled className="text-[15px]" />
                <span>{panel.badgeText}</span>
              </span>
              <span className="shrink-0 font-mono text-mono-sm text-light-on-primary tabular-nums">
                {panel.stat}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <h1 className="text-balance font-display text-display-lg-mobile text-light-on-primary sm:text-display-lg">
                {panel.title}
              </h1>
              <p className="text-pretty font-body text-body-lg text-light-on-primary">{panel.description}</p>
            </div>

            {panel.extra}
          </div>

          <div className="overflow-hidden rounded-lg bg-light-surface-container-lowest p-1.5 shadow-md">
            <img
              src={showcase}
              alt="Curated variety of electronics, fashion, footwear, and home essentials available on Pick-n-go"
              className={cn("w-full rounded-md object-cover", panel.imageClassName ?? "h-48 sm:h-56")}
            />
          </div>
        </section>

        <section aria-label={cardAriaLabel} className="flex items-stretch lg:col-span-7">
          <article
            className={cn(
              "flex w-full flex-col rounded-lg border border-light-outline-variant/70 bg-light-surface-container-lowest p-gutter-lg shadow-lg sm:p-gutter-xl",
              cardJustify === "between" ? "justify-between gap-gutter-md" : "justify-center gap-gutter-lg"
            )}
          >
            {children}
          </article>
        </section>
      </div>
    </main>
  </div>
);
