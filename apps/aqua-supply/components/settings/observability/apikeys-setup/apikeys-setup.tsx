import { Button } from '@/components/ui/button';
import InputWithLabel, { InputType } from '@/components/ui/input-with-label';
import { Large } from '@/components/ui/typography';
import {
  APIKeyValue,
  Manifest,
  ManifestProvider,
  ProviderRow,
  useCreateBulkKeys,
  useGetAPIKeyManifest,
  useGetAPIKeyValue,
} from '@/hooks/data-fetching/useAPIKeyObservability';
import { useProjects } from '@/hooks/data-fetching/useProjects';
import { PlusCircle, Trash2 } from 'lucide-react';
import React from 'react';

export interface APIKeySetupHandle {
  submit: () => void | Promise<void>;
}

const buildEmptyRow = (provider: ManifestProvider): ProviderRow =>
  provider.config.reduce<ProviderRow>((acc, field) => {
    acc[field.id] = '';
    return acc;
  }, {});

const mergeManifestIntoData = (m: Manifest, data: APIKeyValue): APIKeyValue => {
  const out: APIKeyValue = {
    ...data,
    providers: { ...(data.providers || {}) },
  };

  m.providers.forEach(p => {
    const existing = out.providers[p.name];
    if (!existing || existing.length === 0) {
      out.providers[p.name] = [buildEmptyRow(p)];
    } else {
      out.providers[p.name] = existing.map(row => {
        const base = buildEmptyRow(p);
        return { ...base, ...row };
      });
    }
  });

  return out;
};

const extractManifest = (raw: any): Manifest | null => {
  const src = raw?.data?.llm_keys_manifest ?? raw?.data ?? raw;
  if (!src) return null;
  if (Array.isArray(src.providers)) {
    return src as Manifest;
  }
  return null;
};

const extractResponseData = (raw: any): APIKeyValue | null => {
  const src = raw?.data ?? raw;
  if (!src) return null;

  if (src.providers) {
    return src as APIKeyValue;
  }
  return null;
};

export const APIKeySetup = React.forwardRef<APIKeySetupHandle, object>((_, ref) => {
  const {
    data: manifestRaw,
    isLoading: isManifestLoading,
    isError: isManifestError,
    error: manifestError,
  } = useGetAPIKeyManifest();

  const {
    data: valuesRaw,
    isLoading: isValuesLoading,
    isError: isValuesError,
    error: valuesError,
  } = useGetAPIKeyValue();

  const { mutateAsync, isPending } = useCreateBulkKeys();

  console.log({ isPending });

  const { data: projectsData } = useProjects();
  const projects = projectsData?.data || [];

  const manifest = React.useMemo(() => extractManifest(manifestRaw), [manifestRaw]);
  const remoteValues = React.useMemo(() => extractResponseData(valuesRaw), [valuesRaw]);

  const [data, setData] = React.useState<APIKeyValue | null>(null);

  React.useEffect(() => {
    if (!manifest || !remoteValues) return;
    setData(prev => {
      if (prev) return prev;
      return mergeManifestIntoData(manifest, remoteValues);
    });
  }, [manifest, remoteValues]);

  const addRow = React.useCallback(
    (providerName: string) => {
      if (!manifest || !data) return;
      const provider = manifest.providers.find(p => p.name === providerName);
      if (!provider) return;
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          providers: {
            ...prev.providers,
            [providerName]: [...(prev.providers[providerName] || []), buildEmptyRow(provider)],
          },
        };
      });
    },
    [manifest, data]
  );

  const removeRow = React.useCallback((providerName: string, rowIndex: number) => {
    setData(prev => {
      if (!prev) return prev;
      const rows = [...(prev.providers[providerName] || [])];
      rows.splice(rowIndex, 1);
      return {
        ...prev,
        providers: { ...prev.providers, [providerName]: rows },
      };
    });
  }, []);

  const updateField = React.useCallback(
    (providerName: string, rowIndex: number, fieldId: string, value: string | string[]) => {
      setData(prev => {
        if (!prev) return prev;
        const nextRows = [...(prev.providers[providerName] || [])];
        nextRows[rowIndex] = { ...nextRows[rowIndex], [fieldId]: value };
        return {
          ...prev,
          providers: { ...prev.providers, [providerName]: nextRows },
        };
      });
    },
    []
  );

  const getUsedProjectIdsWithinProvider = React.useCallback(
    (providerName: string, exceptRowIndex: number) => {
      const used = new Set<string>();
      const rows = data?.providers?.[providerName] || [];

      const projectFieldIds =
        manifest?.providers
          ?.find(p => p.name === providerName)
          ?.config.filter(f => f.type === 'multi_select')
          .map(f => f.id) ?? [];

      rows.forEach((row, idx) => {
        if (idx === exceptRowIndex) return;
        projectFieldIds.forEach(fid => {
          const v = row[fid];
          if (Array.isArray(v)) v.forEach(x => x && used.add(x));
          else if (v) used.add(v as string);
        });
      });

      return used;
    },
    [data, manifest]
  );

  React.useImperativeHandle(
    ref,
    (): APIKeySetupHandle => ({
      submit: async () => {
        if (!data || !manifest) return;
        try {
          const pretty = manifest.providers.reduce<Record<string, ProviderRow[]>>((acc, p) => {
            acc[p.name] = data.providers[p.name] || [];
            return acc;
          }, {});

          await mutateAsync({ api_keys_config: pretty });
        } catch (error) {
          console.error(error);
        }
      },
    })
  );

  if (isManifestLoading || isValuesLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <span className="opacity-70">Loading API key setup…</span>
      </div>
    );
  }

  if (isManifestError || isValuesError || !manifest) {
    return (
      <div className="py-6">
        <p className="text-red-600">
          {isManifestError
            ? `Failed to load manifest: ${(manifestError as any)?.message ?? 'Unknown error'}`
            : isValuesError
            ? `Failed to load existing values: ${(valuesError as any)?.message ?? 'Unknown error'}`
            : 'Manifest is missing or invalid.'}
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-6">
        <p className="opacity-70">No data available for API key setup.</p>
      </div>
    );
  }

  return (
    <div>
      {manifest.providers.map(provider => {
        const rows = data.providers[provider.name] || [];
        return (
          <div key={provider.name} className="flex flex-col gap-2 mt-4">
            <div className="flex gap-2 items-center">
              <Large>{provider.name}</Large>
              <Button
                type="button"
                variant="icon_ghost"
                className="p-0 hover:bg-transparent"
                onClick={() => addRow(provider.name)}
                title={`Add ${provider.name} key`}
              >
                <PlusCircle />
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {rows.map((row, rowIndex) => (
                <div key={`${provider.name}-${rowIndex}`} className="mb-4 border rounded-md p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm opacity-70">
                      {provider.name} {rowIndex + 1}
                    </span>
                    <Button
                      type="button"
                      variant="icon_ghost"
                      className="p-0 hover:bg-none"
                      onClick={() => removeRow(provider.name, rowIndex)}
                      title="Remove this row"
                    >
                      <Trash2 />
                    </Button>
                  </div>

                  {provider.config.map(field => {
                    const used = getUsedProjectIdsWithinProvider(provider.name, rowIndex);

                    const currentValue = row[field.id];
                    const currentId = Array.isArray(currentValue) ? currentValue[0] : currentValue;

                    const options =
                      field.type === 'multi_select'
                        ? projects
                            .filter(p => p.id === currentId || !used.has(p.id))
                            .map(p => ({ label: p.name, value: p.id }))
                        : [];

                    return (
                      <div key={field.id} className="mb-2">
                        <InputWithLabel
                          label={field.label}
                          type={
                            ((field.is_masked ? 'password' : field.type) as InputType) || 'text'
                          }
                          value={row[field.id] ?? ''}
                          placeholder={field.placeholder}
                          isRequired={!!field.is_required}
                          isDisabled={!!field.is_disabled}
                          options={options}
                          onChange={(arg: React.ChangeEvent<HTMLInputElement> | string) => {
                            const value =
                              typeof arg === 'string'
                                ? arg
                                : field.type === 'multi_select'
                                ? arg
                                : arg?.target?.value ?? '';
                            updateField(
                              provider.name,
                              rowIndex,
                              field.id,
                              value as string | string[]
                            );
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
});

APIKeySetup.displayName = 'APIKeySetup';
