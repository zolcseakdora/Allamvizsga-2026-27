import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { WEEKDAYS } from '@/src/constants/event-days';
import { useAuth } from '@/src/context/AuthContext';
import { useEventSeason } from '@/src/context/EventSeasonContext';
import { useToast } from '@/src/context/ToastContext';
import { useEventPrograms } from '@/src/hooks/use-event-programs';
import { usePrograms } from '@/src/hooks/use-programs';
import { useSchedulePrograms } from '@/src/hooks/use-schedule-programs';
import { makeThumbnail, processImage } from '@/src/services/images';
import { saveLegacyProgram } from '@/src/services/programs';
import { isValidProgramTime, normalizeProgramTime, splitProgramTime } from '@/src/utils/program-time';

type EditableProgram = {
  title?: string;
  time?: string;
  helyszín?: string;
  day?: string;
  dayId?: string;
  description?: string;
  image?: string;
  thumb?: string;
  isHeadline?: boolean;
};

function getWeekdayFromDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.toISOString().slice(0, 10) !== value) return null;

  return WEEKDAYS[(date.getUTCDay() + 6) % 7] ?? null;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function useProgramForm({ programId, dayId }: { programId?: string; dayId?: string }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { eventType, edition } = useEventSeason();
  const {
    days: eventDays,
    refresh: refreshEventDays,
    saveDay,
    deleteDay,
    saveProgram,
  } = useEventPrograms(edition);
  const { getProgram: getLegacyProgram } = usePrograms();
  const { getProgram: getScheduleProgram } = useSchedulePrograms();
  const { user } = useAuth();
  const isFebrutalis = eventType === 'februtalis';

  const [weekday, setWeekday] = useState('Szerda');
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  // A régi (pl. „21:30-00:00”) időpontok befejezése; az űrlapon nincs külön mezője.
  const [endTime, setEndTime] = useState<string>();
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isHeadline, setIsHeadline] = useState(false);
  const [imagePreview, setImagePreview] = useState<string>();
  const [imagePayload, setImagePayload] = useState<{ image: string; thumb: string }>();
  const [date, setDate] = useState('');
  const [chosenDayId, setChosenDayId] = useState<string | null>(null);
  const [newDayName, setNewDayName] = useState('');
  const [newDayDate, setNewDayDate] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const selectedDayId = !isFebrutalis || eventDays.length === 0
    ? null
    : chosenDayId && eventDays.some((day) => day.id === chosenDayId)
      ? chosenDayId
      : eventDays[0].id;

  // A meglévő napok betöltése nélkül a mentés nem találja a kiválasztott dátum
  // napját, és minden új programhoz új nap-dokumentumot hozna létre.
  useEffect(() => {
    void refreshEventDays().catch((error: unknown) => {
      showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    });
  }, [refreshEventDays, showToast, t]);

  useEffect(() => {
    if (!programId) return undefined;

    let isActive = true;
    const loadProgram = async () => {
      const program: EditableProgram | null = isFebrutalis && dayId
        ? await getScheduleProgram(programId, dayId)
        : await getLegacyProgram(programId);

      if (!isActive) return;
      if (!program) {
        showToast(t('programs.notFound'), 'error');
        return;
      }
      const programDay = eventDays.find((day) => day.id === program.dayId);
      const programWeekday = program.day && WEEKDAYS.includes(program.day) ? program.day : 'Szerda';
      setIsEditing(true);
      setTitle(program.title ?? '');
      const { start, end } = splitProgramTime(program.time);
      setTime(start ?? program.time ?? '');
      setEndTime(end);
      setLocation(program.helyszín ?? '');
      setWeekday(programWeekday);
      setNewDayName(programWeekday);
      setDate(programDay?.date ?? '');
      setNewDayDate(programDay?.date ?? '');
      if (program.day && eventDays.some((day) => day.weekday === program.day)) {
        setChosenDayId(eventDays.find((day) => day.weekday === program.day)?.id ?? null);
      } else if (dayId) {
        setChosenDayId(dayId);
      }
      setDescription(program.description ?? '');
      setIsHeadline(program.isHeadline === true);
      setImagePreview(program.thumb ?? program.image);
      setImagePayload(undefined);
    };

    loadProgram().catch((error: unknown) => {
      if (isActive) showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    });

    return () => {
      isActive = false;
    };
  }, [dayId, eventDays, getLegacyProgram, getScheduleProgram, isFebrutalis, programId, showToast, t]);

  const selectWeekday = (nextWeekday: string) => {
    setWeekday(nextWeekday);
    setNewDayName(nextWeekday);
    const existingDay = eventDays.find((day) => day.weekday === nextWeekday);
    setChosenDayId(existingDay?.id ?? null);
    setNewDayDate(existingDay?.date ?? '');
    setDate(existingDay?.date ?? '');
  };

  const selectDay = (nextDayId: string) => {
    setChosenDayId(nextDayId);
    const day = eventDays.find((item) => item.id === nextDayId);
    if (!day) return;
    setWeekday(day.weekday);
    setNewDayName(day.weekday);
    setNewDayDate(day.date);
    setDate(day.date);
  };

  const changeDate = (nextDate: string) => {
    setDate(nextDate);
    setNewDayDate(nextDate);
  };

  const addDay = async () => {
    if (!isFebrutalis || !edition) return;

    const dayWeekday = newDayName.trim();
    const dayDate = newDayDate.trim();
    if (!dayWeekday || !dayDate) {
      showToast(t('alerts.requiredFields'), 'error');
      return;
    }
    if (getWeekdayFromDate(dayDate) !== dayWeekday) {
      showToast(t('alerts.invalidProgramDate'), 'error');
      return;
    }

    try {
      const existingDay = eventDays.find((day) => day.date === dayDate);
      if (existingDay && existingDay.weekday !== dayWeekday) {
        showToast(t('alerts.invalidProgramDate'), 'error');
        return;
      }
      const savedDayId = await saveDay({
        ...(existingDay ? { id: existingDay.id } : {}),
        date: dayDate,
        weekday: dayWeekday,
        order: eventDays.length,
        isProgramDayOnly: dayDate < edition.startDate || dayDate > edition.endDate,
      });
      setChosenDayId(savedDayId);
      setNewDayName('');
      setNewDayDate('');
      setDate('');
      showToast(t('admin.dayAdded'));
    } catch (error) {
      showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    }
  };

  const removeDay = async (removedDayId: string) => {
    if (!isFebrutalis) return;

    try {
      await deleteDay(removedDayId);
      if (selectedDayId === removedDayId) {
        setChosenDayId(eventDays.find((day) => day.id !== removedDayId)?.id ?? null);
      }
      showToast(t('admin.dayDeleted'));
    } catch (error) {
      showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    }
  };

  const pickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast(t('alerts.permissionRequired'), 'error');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
        base64: false,
      });
      const uri = result.canceled ? undefined : result.assets[0]?.uri;
      if (!uri) return;

      const [{ dataUrl: image }, { dataUrl: thumb }] = await Promise.all([
        processImage(uri, { maxSide: 1200, quality: 0.7, maxBytes: 700000 }),
        makeThumbnail(uri),
      ]);
      setImagePreview(thumb);
      setImagePayload({ image, thumb });
    } catch (error) {
      if (error instanceof Error && error.message === 'image-too-large') {
        showToast(t('alerts.imageTooLarge'), 'error');
        return;
      }
      showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    }
  };

  const save = async () => {
    // A helyszín nem kötelező (a Firestore-szabály és a régi programok sem követelik
    // meg); hiányában a felület a „Helyszín hamarosan” feliratot mutatja.
    if (!title.trim()) {
      showToast(t('alerts.fillProgramFields'), 'error');
      return;
    }
    // „9:00” is elfogadható: mentés előtt „09:00” alakra hozzuk.
    const startsAt = normalizeProgramTime(time) ?? time.trim();
    if (!isValidProgramTime(startsAt)) {
      showToast(t('alerts.invalidProgramTime'), 'error');
      return;
    }

    setIsSaving(true);
    try {
      if (edition) {
        const programDate = date.trim();
        if (programDate && getWeekdayFromDate(programDate) !== weekday) {
          showToast(t('alerts.invalidProgramDate'), 'error');
          return;
        }

        let targetDay = programDate
          ? eventDays.find((day) => day.date === programDate)
          : eventDays.find((day) => day.id === selectedDayId && day.weekday === weekday)
            ?? eventDays.find((day) => day.weekday === weekday);
        if (targetDay && targetDay.weekday !== weekday) {
          showToast(t('alerts.invalidProgramDate'), 'error');
          return;
        }
        if (!targetDay) {
          if (!programDate) {
            showToast(t('alerts.requiredFields'), 'error');
            return;
          }
          const createdDayId = await saveDay({
            date: programDate,
            weekday,
            order: eventDays.length,
            isProgramDayOnly: programDate < edition.startDate || programDate > edition.endDate,
          });
          targetDay = { id: createdDayId, date: programDate, weekday, order: eventDays.length };
        }

        await saveProgram({
          id: programId,
          dayId: targetDay.id,
          title,
          startsAt,
          endsAt: endTime,
          location,
          description,
          type: 'other',
          status: 'scheduled',
          isHeadline,
          image: imagePayload,
        });
      } else {
        await saveLegacyProgram({
          id: programId,
          title,
          time: startsAt,
          location,
          day: weekday,
          description,
          image: imagePayload,
        }, user?.uid);
      }

      setTitle('');
      setTime('');
      setEndTime(undefined);
      setLocation('');
      setDescription('');
      setIsHeadline(false);
      setImagePreview(undefined);
      setDate('');
      setNewDayDate('');
      setImagePayload(undefined);
      showToast(t(isEditing ? 'alerts.programUpdated' : 'alerts.programAdded', { day: weekday }), 'success');
      router.replace('/schedule');
    } catch (error) {
      showToast(t('alerts.generic', { message: errorMessage(error) }), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isFebrutalis,
    eventDays,
    selectedDayId,
    weekday,
    date,
    title,
    time,
    location,
    description,
    isHeadline,
    imagePreview,
    isEditing,
    isSaving,
    setTitle,
    setTime,
    setLocation,
    setDescription,
    setIsHeadline,
    selectWeekday,
    selectDay,
    changeDate,
    addDay,
    removeDay,
    pickImage,
    save,
  };
}
