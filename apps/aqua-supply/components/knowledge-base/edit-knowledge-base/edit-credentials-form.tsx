import InputWithLabel, { InputType } from '@/components/ui/input-with-label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Small } from '@/components/ui/typography';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { useGetDBCredentials, useGetDBEngine } from '@/hooks/data-fetching/useKnowledgebase';
import { Check } from 'lucide-react';
import Image from 'next/image';
import { useEffect } from 'react';

const EditCredentialsFrom = () => {
  const {
    knowledgebaseData,
    onConfigChange,
    setConfigValue,
    configValue,
    setDataSource,
    dataSource,
    setInitialConfigValue,
  } = useKnowledgeBase();

  const { data, isPending } = useGetDBCredentials(
    knowledgebaseData?.db_engine_credential_id ?? undefined
  );

  const dbCredentials = data?.data?.results;

  const { data: dbEngineData, isPending: isEnginePending } = useGetDBEngine(
    dbCredentials?.db_engine_id
  );

  useEffect(() => {
    if (dbEngineData?.data?.results) {
      setDataSource(dbEngineData.data.results);
    }
  }, [dbEngineData?.data?.results, setDataSource]);

  const dbCreds: Record<string, string> = {
    display_name: dbCredentials?.display_name || '',
    ...(dbCredentials?.credentials || {}),
  };

  useEffect(() => {
    if (dbCredentials) {
      setConfigValue(dbCreds);
      if (setInitialConfigValue) setInitialConfigValue(dbCreds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (!knowledgebaseData?.db_engine_credential_id) {
    return (
      <div className="text-gray-500 text-sm">
        No credentials set up. Please set up database credentials first.
      </div>
    );
  }

  if (isPending || isEnginePending) {
    return <div className="text-gray-500">Loading credentials...</div>;
  }

  if (!dataSource) {
    return <div className="text-red-500">No database engine selected.</div>;
  }

  return (
    <div className="max-w-[1000px]">
      <div className="mt-6">
        <ToggleGroup
          type="single"
          value={dataSource?.id}
          // onValueChange={val => setDataSource(val)}
          className="w-[170px]"
        >
          <ToggleGroupItem
            key={'ds.id'}
            value={'ds.id'}
            className="flex items-center justify-start h-[56px] w-full border rounded-lg text-left shadow-sm hover:bg-accent hover:text-accent-foreground border-primary bg-gray-50"
          >
            <Image
              src={(dataSource?.manifest['db_image_url'] as string) || '/images/db.svg'}
              alt={dataSource?.db_engine_name}
              width={20}
              height={20}
            />
            <Small>{dataSource.db_engine_name}</Small>
            <Check className="ml-auto h-4 w-4 text-primary" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="space-y-2 mt-4">
        {dataSource?.manifest?.db_connection_config?.map(config => (
          <InputWithLabel
            key={config.id}
            label={config.label}
            type={config.type as InputType}
            placeholder={config.tooltip}
            isRequired={config.is_required === 'true'}
            pattern={config.regex_validation}
            onChange={value => onConfigChange(config.id, value)}
            value={configValue[config.id]}
          />
        ))}
      </div>
    </div>
  );
};

export default EditCredentialsFrom;
