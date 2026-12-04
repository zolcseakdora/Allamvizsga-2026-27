import type { EventSeason } from '@/src/constants/event-schedule';

export type NotificationAudience = 'everyone' | 'captains' | 'organizers';

export type Notification = {
  id: string;
  title: string;
  body: string;
  createdAt: Date | null;
  createdBy: string;
  createdByName: string;
  eventType: EventSeason;
  audience: NotificationAudience;
};
