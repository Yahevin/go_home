import React, { useEffect, useRef, useState } from 'react';
import DownloadIcon from '@mui/icons-material/Download';
import Button from '@mui/material/Button';
import { Wrap } from './styles';

// событие установки PWA (без стандартного типа в lib.dom)
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export const Download = () => {
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const [isStandAlone, setIsStandAlone] = useState(true);

  useEffect(() => {
    const handler = () => {
      setIsStandAlone(true);
    };

    window.addEventListener('appinstalled', handler);
    return () => {
      window.removeEventListener('appinstalled', handler);
    };
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      deferredPrompt.current = e as BeforeInstallPromptEvent;
      setIsStandAlone(false);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleClick = async () => {
    if (deferredPrompt.current) {
      deferredPrompt.current.prompt();
      const { outcome } = await deferredPrompt.current.userChoice;
      if (outcome === 'accepted') {
        deferredPrompt.current = null;
      }
    }
  };

  if (isStandAlone) return null;

  return (
    <Wrap>
      <Button onClick={handleClick}>
        <DownloadIcon />
      </Button>
    </Wrap>
  );
};
