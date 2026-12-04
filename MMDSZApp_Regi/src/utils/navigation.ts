import type { ImperativeRouter } from 'expo-router';

import type { NavigationItem } from '@/src/constants/roles';

type BackCapableRouter = Pick<ImperativeRouter, 'back' | 'canGoBack' | 'replace'>;

export function goBackOrHome(router: BackCapableRouter) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

export function openNavigationItem(
  item: NavigationItem,
  router: Pick<ImperativeRouter, 'push' | 'replace'>,
  logout: () => Promise<void>,
) {
  if (item.action === 'logout') {
    void logout();
  } else if (item.route) {
    if (item.params) {
      router.push({ pathname: item.route, params: item.params });
    } else if (item.modal || item.navigation === 'push') {
      router.push(item.route);
    } else {
      router.replace(item.route);
    }
  }
}
