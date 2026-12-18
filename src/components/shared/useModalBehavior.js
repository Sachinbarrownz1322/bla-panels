import { useEffect, useRef } from 'react';

const modalStack = [];
let originalBodyOverflow = null;

export default function useModalBehavior({ open, onClose, containerRef, closeOnEscape = true, lockScroll = true, restoreFocus = true }) {
  const triggerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    triggerRef.current = document.activeElement;
    const entry = { containerRef, lockScroll };
    if (lockScroll && !modalStack.some((item) => item.lockScroll)) {
      originalBodyOverflow = document.body.style.overflow;
    }
    if (lockScroll) document.body.style.overflow = 'hidden';
    modalStack.push(entry);

    const handleKeyDown = (event) => {
      if (!closeOnEscape || modalStack.at(-1) !== entry) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key === 'Tab' && containerRef?.current) {
        const focusable = containerRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) {
          event.preventDefault();
          containerRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const frame = requestAnimationFrame(() => {
      if (!modalStack.includes(entry) || !containerRef?.current?.isConnected) return;
      const first = containerRef?.current?.querySelector(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      (first || containerRef?.current)?.focus();
    });

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(frame);
      const index = modalStack.lastIndexOf(entry);
      if (index >= 0) modalStack.splice(index, 1);
      if (lockScroll && !modalStack.some((item) => item.lockScroll)) {
        document.body.style.overflow = originalBodyOverflow ?? '';
        originalBodyOverflow = null;
      }
      if (restoreFocus && triggerRef.current instanceof HTMLElement) {
        triggerRef.current.focus();
      }
    };
  }, [open, containerRef, closeOnEscape, lockScroll, restoreFocus]);
}
