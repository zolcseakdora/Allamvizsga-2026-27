import { t } from 'i18next';
import { useCallback, useState } from 'react';

import { isProgramTypeVisible } from '@/src/constants/event-programs';
import { deleteEventDay as deleteEventDayCallable } from '@/src/services/event-admin';
import * as eventProgramsService from '@/src/services/event-programs';
import type { EventDayInput, EventProgramInput } from '@/src/services/event-programs';
import type { EventDay, EventEdition, EventProgramItem } from '@/src/types/event';

function requireEditableEdition(edition: EventEdition | null, errorKey: string) {
  if (!edition || edition.id.startsWith('preview-')) {
    throw new Error(t(errorKey));
  }
  return edition;
}

export function useEventPrograms(edition: EventEdition | null) {
  const [days, setDays] = useState<EventDay[]>([]);
  const [programs, setPrograms] = useState<EventProgramItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!edition) {
      setDays([]);
      setPrograms([]);
      setError(null);
      setHasLoaded(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const nextDays = await eventProgramsService.getEventDays(edition.id);
      const programsByDay = await Promise.all(
        nextDays.map((day) => eventProgramsService.getDayProgramItems(edition.id, day.id)),
      );
      const nextPrograms = programsByDay.flatMap((dayPrograms, index) => dayPrograms
        .filter((program) => isProgramTypeVisible(
          edition.type,
          nextDays[index].weekday,
          program.type,
        )));

      setDays(nextDays);
      setPrograms(nextPrograms);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      setIsLoading(false);
      setHasLoaded(true);
    }
  }, [edition]);

  const saveDay = useCallback(async (day: EventDayInput) => {
    const editableEdition = requireEditableEdition(edition, 'errors.noEditionForDays');
    const dayId = await eventProgramsService.saveEventDay(editableEdition, day);
    await refresh();
    return dayId;
  }, [edition, refresh]);

  const deleteDay = useCallback(async (dayId: string) => {
    const editableEdition = requireEditableEdition(edition, 'errors.noEditionForDays');
    await deleteEventDayCallable(editableEdition.id, dayId);
    await refresh();
  }, [edition, refresh]);

  const getDay = useCallback(async (dayId: string) => {
    if (!edition) return null;
    return eventProgramsService.getEventDay(edition.id, dayId);
  }, [edition]);

  const saveProgram = useCallback(async (program: EventProgramInput) => {
    const editableEdition = requireEditableEdition(edition, 'errors.noEditionForPrograms');
    const programId = await eventProgramsService.saveProgramItem(editableEdition, program);
    await refresh();
    return programId;
  }, [edition, refresh]);

  const getProgram = useCallback(async (dayId: string, programId: string) => {
    if (!edition) return null;
    return eventProgramsService.getProgramItem(edition.id, dayId, programId);
  }, [edition]);

  const getProgramImage = useCallback(async (dayId: string, programId: string) => {
    if (!edition) return null;
    return eventProgramsService.getProgramItemImage(edition.id, dayId, programId);
  }, [edition]);

  const deleteProgram = useCallback(async (dayId: string, programId: string) => {
    if (!edition) throw new Error(t('errors.noEditionSelected'));
    if (edition.id.startsWith('preview-')) {
      throw new Error(t('errors.previewReadOnly'));
    }
    await eventProgramsService.deleteProgramItem(edition.id, dayId, programId);
    setPrograms((current) => current.filter((program) => program.id !== programId));
  }, [edition]);

  return {
    days,
    programs,
    isLoading,
    hasLoaded,
    error,
    refresh,
    saveDay,
    deleteDay,
    getDay,
    saveProgram,
    getProgram,
    getProgramImage,
    deleteProgram,
  };
}
