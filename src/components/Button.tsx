import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
  size?: 'md' | 'lg' | 'xl';
};

const base =
  'inline-flex min-w-12 items-center justify-center gap-2 font-bold transition-colors ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const variants = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border-2 border-border bg-surface text-ink hover:bg-surface-alt',
};

// Every size is at least 48px tall. The sizes also set the rounding: the biggest one is a pill.
const sizes = {
  md: 'min-h-12 rounded-lg px-5 py-2 text-base',
  lg: 'min-h-12 rounded-lg px-7 py-3 text-xl',
  xl: 'min-h-20 rounded-full px-12 py-4 text-3xl shadow-[0_6px_0_var(--color-primary-hover)]',
};

/** The button look, for things that are links but should look like buttons. */
export function buttonClasses(
  variant: keyof typeof variants = 'primary',
  size: keyof typeof sizes = 'md',
) {
  return cx(base, variants[variant], sizes[size]);
}

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return <button type={type} className={cx(buttonClasses(variant, size), className)} {...props} />;
}
