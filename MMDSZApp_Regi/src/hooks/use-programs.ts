import { useCallback, useState } from 'react';

import * as programsService from '@/src/services/programs';
import type { Program } from '@/src/types/program';

function getFestivalTimeScore(time: string | undefined) {
  if (!time) return 99999;

  const match = time.match(/(\d{1,2}):(\d{2})/);
  if (!match) return 99999;

  let hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (hours < 7) hours += 24;

  return hours * 60 + minutes;
}

export function usePrograms() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const nextPrograms = await programsService.getPrograms();
      nextPrograms.sort((left, right) => getFestivalTimeScore(left.time) - getFestivalTimeScore(right.time));
      setPrograms(nextPrograms);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteProgram = useCallback(async (programId: string) => {
    await programsService.deleteProgram(programId);
    setPrograms((currentPrograms) => currentPrograms.filter((program) => program.id !== programId));
  }, []);

  return {
    programs,
    isLoading,
    error,
    refresh,
    getProgram: programsService.getProgram,
    getProgramImage: programsService.getProgramImage,
    deleteProgram,
  };
}
