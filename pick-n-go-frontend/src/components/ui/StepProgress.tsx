interface StepProgressProps {
  label: string;
  /** Right-hand counter, e.g. "33% ready" or "2/6 digits". */
  status: string;
  /** 0–100 */
  percent: number;
}

/** "Step x of 2" header with a thin progress bar. */
export const StepProgress = ({ label, status, percent }: StepProgressProps) => (
  <div className="flex flex-col gap-gutter-xs">
    <div className="flex items-center justify-between gap-gutter-sm">
      <span className="font-label text-label-sm text-light-primary">{label}</span>
      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums" aria-live="polite">
        {status}
      </span>
    </div>
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-light-surface-container"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
    >
      <div
        className="h-full rounded-full bg-light-primary transition-all duration-surface-enter ease-surface-enter"
        style={{ width: `${percent}%` }}
      />
    </div>
  </div>
);
