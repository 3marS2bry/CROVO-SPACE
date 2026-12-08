import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_TELEGRAM_CHANNEL_URL, resolveTelegramChannelUrl } from '../config/contact';
import { getCachedConfig, subscribeFastStore } from '../utils/fastStore';

export const CROVO_TELEGRAM_URL = DEFAULT_TELEGRAM_CHANNEL_URL;

interface TelegramModalContextValue {
  isOpen: boolean;
  source: string | null;
  telegramChannelUrl: string;
  openTelegramModal: (source?: string) => void;
  closeTelegramModal: () => void;
}

const TelegramModalContext = createContext<TelegramModalContextValue>({
  isOpen: false,
  source: null,
  telegramChannelUrl: DEFAULT_TELEGRAM_CHANNEL_URL,
  openTelegramModal: () => {},
  closeTelegramModal: () => {},
});

export const TelegramModalProvider: React.FC<{
  children: React.ReactNode;
  telegramChannelUrl?: string | null;
}> = ({ children, telegramChannelUrl }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [cachedChannelUrl, setCachedChannelUrl] = useState<string | null | undefined>(
    () => getCachedConfig()?.telegramChannelUrl
  );

  useEffect(() => {
    return subscribeFastStore(() => {
      setCachedChannelUrl(getCachedConfig()?.telegramChannelUrl);
    });
  }, []);

  const resolvedChannelUrl = resolveTelegramChannelUrl({
    telegramChannelUrl: telegramChannelUrl || cachedChannelUrl,
  });

  const openTelegramModal = useCallback((triggerSource?: string) => {
    setSource(triggerSource || null);
    setIsOpen(true);
  }, []);

  const closeTelegramModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <TelegramModalContext.Provider
      value={{
        isOpen,
        source,
        telegramChannelUrl: resolvedChannelUrl,
        openTelegramModal,
        closeTelegramModal,
      }}
    >
      {children}
    </TelegramModalContext.Provider>
  );
};

export function useTelegramModal() {
  return useContext(TelegramModalContext);
}
