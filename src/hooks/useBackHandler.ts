import { useEffect, useRef } from 'react';

export function useBackHandler(isOpen: boolean, onClose: () => void) {
  const isPoppingRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      window.history.pushState({ modalOpen: true }, '', window.location.hash);
    }

    const handlePopState = () => {
      if (isOpen) {
        isPoppingRef.current = true;
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (isOpen && !isPoppingRef.current) {
        // Modal was closed programmatically or by UI interaction,
        // so we need to remove the pushState we added.
        window.history.back();
      }
      isPoppingRef.current = false;
    };
  }, [isOpen]);
}
