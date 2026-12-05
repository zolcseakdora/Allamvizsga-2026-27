import { StyleSheet } from 'react-native';

import { colors } from '@/src/theme/colors';

export const authStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },

  webWrapper: {
    width: '100%',
    maxWidth: 450,
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },

  scrollContainer: {
    flexGrow: 1,
    paddingVertical: 20,
  },

  logo: {
    width: 100,
    height: 100,
    marginBottom: 16,
    alignSelf: 'center',
  },

  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
    textAlign: 'center',
    letterSpacing: 1,
  },

  role: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 4,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 20,
    textAlign: 'center',
  },

  eventSelector: {
    alignSelf: 'center',
    marginBottom: 20,
  },

  hint: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 12,
    textAlign: 'center',
  },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: colors.surface,
    color: colors.text,
  },


  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: colors.surface,
  },

  passwordInput: {
    flex: 1,
    padding: 12,
    color: colors.text,
  },

  eyeIconContainer: {
    paddingHorizontal: 12,
  },

  solidButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },

  solidButtonText: {
    color: colors.text,
    fontWeight: 'bold',
    letterSpacing: 1,
    textAlign: 'center',
  },

  toggleMode: {
    marginTop: 25,
    alignItems: 'center',
  },

  toggleModeText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: 'bold',
  },
  forgotPassword: { alignSelf: 'center', marginTop: 14 },
  forgotPasswordText: { color: colors.textMuted, fontSize: 13, textDecorationLine: 'underline' },
});
