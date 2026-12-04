import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, Animated } from 'react-native';
import { colors } from '@/src/theme/colors';

type ToastProps = {
  message: string;
  type?: 'success' | 'error' | 'info';
  visible: boolean;
  onHide: () => void;
};

const TOAST_COLORS: Record<NonNullable<ToastProps['type']>, string> = {
  success: colors.success,
  error: colors.primary,
  info: colors.border,
};

export function Toast({ message, type = 'success', visible, onHide }: ToastProps) {
  const [translateY] = useState(() => new Animated.Value(-100));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    if (visible) {
      Animated.timing(translateY, {
        toValue: 50,
        duration: 300,
        useNativeDriver: true,
      }).start();

      timer = setTimeout(() => {
        Animated.timing(translateY, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          onHide();
        });
      }, 3500);
    }

    return () => {
      clearTimeout(timer);
    };
  }, [visible, message, onHide, translateY]);

  if (!visible) return null;

  const backgroundColor = TOAST_COLORS[type];

  return (
    <Animated.View style={[styles.container, { transform: [{ translateY }], backgroundColor }]}>
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    zIndex: 9999,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  text: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
});