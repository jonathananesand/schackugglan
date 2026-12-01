import * as RadixDialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from './cx';
import { Icon } from './Icon';
import { ICON_BUTTON_CLASS } from './iconButtonClass';

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /**
   * The control that opens the dialog, when there is one. Radix returns focus to it on close,
   * which a keyboard user needs.
   */
  trigger?: ReactNode;
};

export function Dialog({ open, onOpenChange, title, description, children, trigger }: DialogProps) {
  const { t } = useTranslation();
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <RadixDialog.Content
          // Radix warns when there is no description. Opt out explicitly when we have none.
          {...(description ? {} : { 'aria-describedby': undefined })}
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border-2 border-border bg-surface p-6 focus:outline-none"
        >
          <RadixDialog.Title className="pr-10 text-2xl font-extrabold">{title}</RadixDialog.Title>
          {description && (
            <RadixDialog.Description className="mt-2 text-ink-muted">
              {description}
            </RadixDialog.Description>
          )}
          <div className="mt-4">{children}</div>
          {/* Last in the DOM so opening still focuses the content first, as the old Stäng row did; it is placed in the corner by CSS. */}
          <RadixDialog.Close asChild>
            <button
              type="button"
              aria-label={t('common.close')}
              title={t('common.close')}
              className={cx(ICON_BUTTON_CLASS, 'absolute top-2 right-2')}
            >
              <Icon name="stang" className="size-6" />
            </button>
          </RadixDialog.Close>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
