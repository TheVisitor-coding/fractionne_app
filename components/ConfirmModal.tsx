'use client';

import { useEffect, useId, useRef } from 'react';

interface Props {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modale de confirmation accessible :
 * - focus trap entre les deux boutons (tab / shift-tab cyclent)
 * - focus initial sur Cancel (option safe par défaut)
 * - Escape ferme → onCancel
 * - aria-labelledby / aria-describedby pointent vers title / message
 * - focus restitué à l'élément déclencheur à la fermeture
 * - overlay capte les taps extérieurs (= cancel)
 * - overscroll-behavior: contain empêche le scroll de la page derrière
 * - animations entrée wrappées motion-safe (respectent prefers-reduced-motion)
 */
export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  onConfirm,
  onCancel,
}: Props) {
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    // Mémorise l'élément actif (le bouton Stop typiquement) pour restituer
    // le focus à la fermeture.
    triggerRef.current = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key === 'Tab') {
        // Focus trap 2-boutons : tab/shift-tab cyclent entre cancel <-> confirm.
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === cancelRef.current) {
            e.preventDefault();
            confirmRef.current?.focus();
          }
        } else {
          if (active === confirmRef.current) {
            e.preventDefault();
            cancelRef.current?.focus();
          }
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      // Au unmount de la modale, restitue le focus.
      triggerRef.current?.focus?.();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-6 backdrop-blur-sm [overscroll-behavior:contain]"
      onClick={onCancel}
      role="presentation"
    >
      <div
        className="scale-fade-in w-full max-w-[22rem] rounded-2xl border border-white/10 bg-surface-elevated p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
      >
        <h2
          id={titleId}
          className="font-display text-xl font-black tracking-tight text-ink-primary"
        >
          {title}
        </h2>
        {message && (
          <p id={messageId} className="mt-2 text-sm leading-relaxed text-ink-primary/65">
            {message}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3">
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className="h-12 w-full rounded-xl bg-red-500/95 font-display font-bold uppercase tracking-[0.18em] text-white hover:brightness-110 active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-[filter]"
          >
            {confirmLabel}
          </button>
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="h-12 w-full rounded-xl bg-white/10 font-display font-semibold text-ink-primary hover:bg-white/15 active:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
