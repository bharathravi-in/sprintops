import type { CreateDailyUpdateInput } from '@sprintops/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dailyApi } from '../services/daily.js';

export function useFeatureDailyUpdates(featureId: string) {
  return useQuery({
    queryKey: ['daily', featureId],
    queryFn: () => dailyApi.forFeature(featureId),
    enabled: !!featureId,
  });
}

export function useCreateDailyUpdate(featureId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDailyUpdateInput) => dailyApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['daily', featureId] }),
  });
}
