'use client';
import { useRef } from 'react';
import { Icon } from './ui';

/** Κουμπί που ανοίγει φόρμα σε παράθυρο. Κλείνει με Esc, με το Χ, ή όταν σταλεί η φόρμα του. */
export default function Modal({ label, title, icon, className, wide, children }: { label: string; title: string; icon?: string; className: string; wide?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>{icon && <Icon name={icon} />}{label}</button>
      <dialog ref={ref} aria-label={title} onSubmit={() => ref.current?.close()}
        onClick={(e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-confirm]'); if (t && !window.confirm(t.dataset.confirm)) e.preventDefault(); }}
        className={`rounded-xl p-0 bg-neutral-0 text-neutral-90 shadow-fluent-8 ${wide ? 'w-[min(94vw,46rem)]' : 'w-[min(94vw,32rem)]'} max-h-[90dvh] overflow-y-auto`}>
        <div className="flex items-center gap-3 px-5 py-3 border-b border-neutral-20 sticky top-0 bg-neutral-0 z-10">
          <h2 className="text-subtitle font-semibold flex-1">{title}</h2>
          <button type="button" aria-label="Κλείσιμο" onClick={() => ref.current?.close()} className="grid place-items-center w-11 h-11 rounded-md hover:bg-neutral-10 text-body-lg">×</button>
        </div>
        <div className="p-5">{children}</div>
      </dialog>
    </>
  );
}
