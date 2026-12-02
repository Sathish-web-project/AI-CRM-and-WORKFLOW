import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  children: React.ReactNode;
}

/**
 * Renders modal overlays directly into document.body so parent transitions,
 * transforms, overflow containers, TopNav, or Sidebar never clip or misalign them.
 */
export default function ModalPortal({ children }: ModalPortalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(children, document.body);
}

/**
 * Returns event handlers for a modal backdrop element so clicking the outer
 * backdrop closes the modal without closing on accidental drag-out selections.
 */
export function backdropCloseProps(onClose: () => void) {
  return {
    onMouseDown: (e: React.MouseEvent<HTMLElement>) => {
      if (e.target === e.currentTarget) {
        e.currentTarget.dataset.backdropDown = '1';
      } else {
        delete e.currentTarget.dataset.backdropDown;
      }
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      const wasDown = e.currentTarget.dataset.backdropDown === '1';
      delete e.currentTarget.dataset.backdropDown;
      if (wasDown && e.target === e.currentTarget) {
        onClose();
      }
    },
  };
}
