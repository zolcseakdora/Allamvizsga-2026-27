import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { useNotifications } from '@/src/hooks/use-notifications';
import type { NotificationAudience } from '@/src/types/notification';
import { errorMessage } from '@/src/utils/error-message';

export function useNotificationComposer() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { eventType } = useEventSeason();
  const { sendNotification } = useNotifications();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<NotificationAudience>('everyone');
  const [isConfirming, setIsConfirming] = useState(false);

  const requestSend = () => {
    if (!title || !body) {
      showToast(t('alerts.notificationRequired'), 'error');
      return;
    }
    setIsConfirming(true);
  };

  const confirmSend = async () => {
    try {
      await sendNotification(title, body, eventType, audience);
      setTitle('');
      setBody('');
      setIsConfirming(false);
      showToast(t('alerts.notificationSent'), 'success');
    } catch (error) {
      const message = errorMessage(error);
      showToast(t('alerts.generic', { message }), 'error');
    }
  };

  return {
    eventType,
    title,
    body,
    audience,
    isConfirming,
    setTitle,
    setBody,
    setAudience,
    requestSend,
    confirmSend,
    cancelSend: () => setIsConfirming(false),
  };
}
