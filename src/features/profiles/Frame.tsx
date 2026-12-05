import type { ReactNode } from 'react';
import { BackButton } from '../../components/BackButton';
import { Owl, type OwlMood } from '../../components/Owl';

/** The yellow ground the choosing screens share: back button, owl and title, then the content. */
export function Frame({
  title,
  back = '/',
  mood = 'glad',
  children,
}: {
  title: string;
  back?: string;
  mood?: OwlMood;
  children: ReactNode;
}) {
  return (
    <main className="brand-checker relative min-h-dvh bg-accent">
      <BackButton to={back} className="absolute top-2 left-2 z-10" />
      <div className="mx-auto flex min-h-dvh w-full max-w-[960px] flex-col items-center justify-center gap-6 px-4 pt-14 pb-6 short:gap-3 short:pt-4 short:pb-3">
        <div className="flex items-center gap-4 short:gap-3">
          <Owl mood={mood} className="size-16 sm:size-28 short:hidden" />
          <h1 className="text-4xl leading-tight text-ink sm:text-5xl short:text-3xl">{title}</h1>
        </div>
        {children}
      </div>
    </main>
  );
}
