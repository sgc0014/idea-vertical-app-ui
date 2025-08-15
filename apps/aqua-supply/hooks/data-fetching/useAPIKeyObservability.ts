import { get, post } from '@/lib/http-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MainResponse } from './types';

type FieldType = 'text' | 'number' | 'email' | 'password' | 'dropdown' | 'multi_select';

export type ManifestField = {
  id: string;
  type: FieldType;
  label: string;
  placeholder: string;
  tooltip: string;
  is_masked: boolean;
  is_disabled: boolean;
  is_required: boolean;
};

export type ManifestProvider = {
  name: string;
  config: ManifestField[];
};

interface APIKeyManifest {
  llm_keys_manifest: {
    providers: ManifestProvider[];
  };
}

export const useGetAPIKeyManifest = () => {
  return useQuery({
    queryKey: ['apikey-manifest'],

    queryFn: () => get<MainResponse<APIKeyManifest>>('/observability/llm-model-keys/manifest/'),
    staleTime: 30 * 1000,
  });
};

export type ProviderRow = Record<string, string | string[]>;
export type ProvidersData = Record<string, ProviderRow[]>;

export type Manifest = {
  providers: ManifestProvider[];
};

export interface APIKeyValue {
  providers: ProvidersData;
  created_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
}

export const useGetAPIKeyValue = () => {
  return useQuery({
    queryKey: ['apikey-value'],
    queryFn: () => get<MainResponse<APIKeyValue>>('/observability/llm-model-keys/'),
    staleTime: 30 * 1000,
  });
};

export interface BulkCreateKeys {
  api_keys_config: ProvidersData;
}

export const useCreateBulkKeys = () => {
  return useMutation<unknown, Error, BulkCreateKeys>({
    mutationKey: ['bulk-key-api'],
    mutationFn: data => post('/observability/llm-model-keys/bulk-create/', data),
  });
};
