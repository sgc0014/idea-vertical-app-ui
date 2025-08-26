import { del, get, post, postForm, put } from '@/lib/http-client';
import queryClient from '@/lib/query-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MainResponse } from './types';
import { AlertSettings } from '@/contexts/alert-context';

// Get alert settings
export const useAlertSettings = () => {
  return useQuery<MainResponse<AlertSettings>, Error>({
    queryKey: ['alert-settings'],
    queryFn: async () => {
      return await get('/alerts/settings');
    },
  });
};

// Save alert settings
export const useSaveAlertSettings = () => {
  return useMutation<MainResponse<void>, Error, AlertSettings>({
    mutationFn: async (settings: AlertSettings) => {
      console.log(settings);
      return await post('/alerts/settings', settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-settings'] });
    },
  });
};

// Get alert history
export const useAlertHistory = () => {
  return useQuery<MainResponse<any[]>, Error>({
    queryKey: ['alert-history'],
    queryFn: async () => {
      return await get('/alerts/history');
    },
  });
};

// Acknowledge alert
export const useAcknowledgeAlert = () => {
  return useMutation<MainResponse<void>, Error, { alertId: string }>({
    mutationFn: async ({ alertId }) => {
      return await post(`/alerts/${alertId}/acknowledge`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-history'] });
    },
  });
};
