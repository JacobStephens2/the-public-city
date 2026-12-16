import { useEffect, useRef } from 'react';

export interface ArchivalMediaItem {
  src: string;
  alt: string;
  title: string;
  subtitle?: string;
  caption?: string;
  credit?: string;
}

interface MediaLightboxProps {
  item: ArchivalMediaItem | null;
  onClose: () => void;
}

export function MediaLightbox({ item, onClose }: MediaLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (item && !dialog.open) {
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
  }, [item]);

  // Mandatory Safari light-dismiss fallback per Modern Web Guidance
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!insideContent) {
        dialog.close();
      }
    };

    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  if (!item) {
    return (
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={onClose}
        aria-label="Archival plate viewer"
        className="hidden"
      />
    );
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={onClose}
      aria-labelledby="lightbox-title"
      className="m-auto w-[min(92vw,860px)] max-h-[92vh] overflow-y-auto rounded-lg border-2 border-[var(--philly-brass)] bg-[var(--paper-card)] p-0 text-[var(--ink-primary)] shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--paper-rule)] bg-[var(--paper-inset)] px-5 py-3">
        <div>
          {item.subtitle && (
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--philly-brick)]">
              {item.subtitle}
            </div>
          )}
          <h2 id="lightbox-title" className="font-atlas text-lg font-bold text-[var(--ink-primary)]">
            {item.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="shrink-0 rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-3 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--paper-bg)] cursor-pointer"
        >
          Close
        </button>
      </div>

      <div className="p-5 space-y-3 bg-[var(--paper-bg)]">
        <div className="flex justify-center rounded border-2 border-[var(--paper-rule)] bg-[#191511] p-2 shadow-inner">
          <img
            src={item.src}
            alt={item.alt}
            className="max-h-[68vh] w-auto max-w-full object-contain rounded-xs"
          />
        </div>
        {(item.caption || item.credit) && (
          <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-4 py-3 text-xs leading-relaxed text-[var(--ink-secondary)] space-y-1">
            {item.caption && <p className="text-[var(--ink-primary)]">{item.caption}</p>}
            {item.credit && (
              <p className="text-[11px] italic text-[var(--ink-muted)]">{item.credit}</p>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
