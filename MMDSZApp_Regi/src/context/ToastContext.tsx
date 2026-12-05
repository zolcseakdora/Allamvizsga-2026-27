import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { t } from 'i18next';

import { Toast } from '@/src/components/feedback/toast';
import { errorMessage } from '@/src/utils/error-message';

type ToastType = 'success' | 'error' | 'info';

type ToastContextType = {
  showToast: (message: string, type?: ToastType) => void;
  showError: (error: unknown) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<ToastType>('success');
  const [isToastVisible, setIsToastVisible] = useState(false);
  const [toastId, setToastId] = useState(0);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastId(prev => prev + 1);
    setIsToastVisible(true);
  }, []);

  const showError = useCallback((error: unknown) => {
    showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
  }, [showToast]);

  const handleHide = useCallback(() => {
    setIsToastVisible(false);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, showError }}>
      {children}
      <Toast
        key={toastId} 
        message={toastMessage}
        type={toastType}
        visible={isToastVisible}
        onHide={handleHide}
      />
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};