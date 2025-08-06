import { Label } from '@/components/ui/label';
import React, { Dispatch, SetStateAction } from 'react';
import { Info, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip } from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Switch } from '@/components/ui/switch';
import { Small } from '@/components/ui/typography';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { IconUpload } from './IconUpload';

export interface TabsItem {
  id: string;
  type: string;
  label: string;
  tooltip?: string;
  is_required: boolean;
  placeholder?: string;
  tab: string;
  is_config_input?: true;
  options?: { value: string; label: string }[];
  toggle?: {
    should_show: boolean;
    toggle_label: string;
    toggle_tooltip: string;
  };
  jsonDefaultValue?: string;
}

export type Config = {
  command: string;
  args: Array<string | number>;
  env: Record<string, string | number>;
};

export const GenericTab = ({
  data,
  formData,
  setFormData,
}: {
  data: TabsItem[];
  formData: Record<string, string | boolean | Record<string, string>>;
  setFormData: Dispatch<SetStateAction<Record<string, string | boolean | Record<string, string>>>>;
}) => {
  const handleChange = (id: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [id]: value,
    }));
  };

  return (
    <div className="space-y-4 mt-4">
      {data.map(value => (
        <MappedComponent
          key={value.id}
          formData={formData}
          handleChange={handleChange}
          value={value}
        />
      ))}
    </div>
  );
};

const MappedComponent = ({
  value,
  formData,
  handleChange,
}: {
  value: TabsItem;

  formData: Record<string, any>;
  handleChange: (id: string, value: any) => void;
}) => {
  if (value.type === 'icon') {
    return (
      <div className="space-y-2">
        <Label>{value.label}</Label>
        <IconUpload
          className="w-10 h-10"
          handleChange={e => handleChange(value.id, e)}
          value={formData[value.id as keyof typeof formData]}
        />
      </div>
    );
  }

  if (value.type === 'text' && !value.is_config_input) {
    return (
      <div className="space-y-2">
        <Label>
          {value.label} {value.is_required && <span className="text-red-500">*</span>}
        </Label>
        <Input
          className="bg-background-second"
          placeholder={value.placeholder}
          value={formData[value.id as keyof typeof formData] ?? ''}
          onChange={e => handleChange(value.id, e.target.value)}
        />
      </div>
    );
  }

  if (value.type === 'textarea' && !value.is_config_input) {
    return (
      <div className="space-y-2">
        <Label>
          {value.label} {value.is_required && <span className="text-red-500">*</span>}
        </Label>
        <Textarea
          placeholder={value.placeholder}
          className="min-h-[100px]"
          value={formData[value.id as keyof typeof formData]}
          onChange={e => handleChange(value.id, e.target.value)}
        />
      </div>
    );
  }

  if (value.type === 'select') {
    return (
      <div className="space-y-2">
        <Label className="flex items-center gap-1.5">
          {value.label} {value.is_required && <span className="text-red-500">*</span>}
          {!!value.tooltip && (
            <Tooltip message={<div dangerouslySetInnerHTML={{ __html: value.tooltip }} />}>
              <Info className="size-4 text-gray-500" />
            </Tooltip>
          )}
        </Label>
        <Select
          value={formData[value.id as keyof typeof formData]}
          onValueChange={e => handleChange(value.id, e)}
        >
          <SelectTrigger className={'data-[placeholder]:text-gray-400'}>
            <SelectValue placeholder="Select Tools Scope" />
          </SelectTrigger>
          <SelectContent className="bg-background-second">
            {value.options?.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }
  if (value.type === 'jsonInput') {
    return (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Label className="flex items-center gap-1.5">
            {value.label} {value.is_required && <span className="text-red-500">*</span>}
            {!!value.tooltip && (
              <Tooltip message={<div dangerouslySetInnerHTML={{ __html: value.tooltip }} />}>
                <Info className="size-4 text-gray-500" />
              </Tooltip>
            )}
          </Label>

          {value.toggle?.should_show && (
            <div className="flex items-center space-x-2">
              <Tooltip
                message={<div dangerouslySetInnerHTML={{ __html: value.toggle.toggle_tooltip }} />}
              >
                <Info className="size-4 text-gray-500" />
              </Tooltip>
              <Label htmlFor="mode-switch">{value.toggle.toggle_label}</Label>
              <Switch
                id="mode-switch"
                checked={formData['is_json_config' as keyof typeof formData]}
                onCheckedChange={e => {
                  handleChange('is_json_config', e);
                }}
              />
            </div>
          )}
        </div>
        {formData['is_json_config' as keyof typeof formData] ? (
          <div>
            <Small className="bg-gray-100 rounded-t-md w-full p-2 border-t-2">JSON</Small>
            <div className="space-y-1 rounded-t-none">
              <Textarea
                className="font-mono h-64 resize-none rounded-t-none"
                value={formData[value.id as keyof typeof formData]}
                onChange={e => handleChange(value.id, e.target.value)}
              />
              {/* {error && <p className="text-sm text-red-600">{error}</p>} */}
            </div>
          </div>
        ) : (
          <JsonForm
            json={formData[value.id as keyof typeof formData]}
            setJsonContent={content => handleChange(value.id, content)}
          />
        )}
      </div>
    );
  }
};

type JsonFormProps = {
  json: string;
  setJsonContent: (content: string) => void;
};

const JsonForm = ({ json, setJsonContent }: JsonFormProps) => {
  let jsonData: Config;
  try {
    jsonData = JSON.parse(json);
  } catch {
    return <Small className="text-red-600">Error: Invalid JSON</Small>;
  }

  const write = (newData: Config) => setJsonContent(JSON.stringify(newData, null, 4));

  const onCommandChange = (value: string) => write({ ...jsonData, command: value });

  const args = jsonData.args || [];
  const onArgsUpdate = (index: number, value: string) => {
    const newArgs = [...args];
    newArgs[index] = value;
    write({ ...jsonData, args: newArgs });
  };
  const onRemoveArgs = (index: number) => {
    const newArgs = args.filter((_, i) => i !== index);
    write({ ...jsonData, args: newArgs });
  };
  const onAddArgs = () => write({ ...jsonData, args: [...args, ''] });

  const env = Object.entries(jsonData?.env) || {};
  const onUpdateEnv = (key: string, value: string) => {
    write({
      ...jsonData,
      env: {
        ...jsonData.env,
        [key]: value,
      },
    });
  };
  const onRemoveenv = (key: string) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [key]: _, ...rest } = jsonData.env;
    write({ ...jsonData, env: rest });
  };
  const onAddEnv = () => write({ ...jsonData, env: { ...jsonData.env, Key: 'Value' } });

  const onenvKeyChange = (oldKey: string, newKey: string) => {
    if (newKey.trim() === '' || oldKey === newKey) return;
    const val = jsonData.env[oldKey];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [oldKey]: _, ...rest } = jsonData.env;
    write({ ...jsonData, env: { ...rest, [newKey]: val } });
  };

  return (
    <div className="space-y-4 bg-gray-50 border rounded">
      <div className="space-y-1 p-4 pb-1">
        <div className="flex items-center">
          <Small className="block font-medium mb-1">
            Commands <span className="text-red-500">*</span>
          </Small>
        </div>
        <Input
          className="w-full bg-background-second"
          value={jsonData.command ?? ''}
          onChange={e => onCommandChange(e.target.value)}
        />
      </div>
      <Separator />

      <div className="space-y-2 px-4 py-1">
        <div className="flex items-center gap-2">
          <Button
            size={'sm'}
            className="flex justify-end"
            onClick={onAddArgs}
            variant={'secondary'}
          >
            + Add Args
          </Button>
          <Tooltip
            message={
              <span>
                A list of arguments passed to the command including flags, options, and the tool
                image
              </span>
            }
          >
            <Info className="size-4 text-gray-500" />
          </Tooltip>
        </div>
        {args.map((item, index) => (
          <div key={index} className="flex items-end gap-2">
            <div className="flex-1">
              <div className="text-sm text-text my-1">
                Value <span className="text-red-400">*</span>
              </div>
              <Input
                className="flex-1 bg-background-second"
                value={String(item) ?? ''}
                onChange={e => onArgsUpdate(index, e.target.value)}
              />
            </div>
            <Button variant="ghost" size="icon" onClick={() => onRemoveArgs(index)}>
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>

      <Separator />

      <div className="space-y-2 px-4 pt-1 pb-4">
        <div className="flex items-center gap-2">
          <Button onClick={onAddEnv} variant={'secondary'} size={'sm'}>
            + Add Env
          </Button>
          <Tooltip
            message={
              <span>
                Environment variables required for the tool to function such as credentials, URLS,
                or config values
              </span>
            }
          >
            <Info className="size-4 text-gray-500" />
          </Tooltip>
        </div>
        {env.map(([key, value], index) => (
          <div key={index} className="flex items-end gap-2 text-text">
            <div className="w-1/3">
              <div className="text-sm my-1">Key</div>

              <Input
                className="bg-background-second"
                defaultValue={key ?? ''}
                onBlur={e => onenvKeyChange(key, e.target.value)}
              />
            </div>
            <div className="flex-1">
              <div className="text-sm my-1">Value</div>

              <Input
                className="bg-background-second"
                value={String(value)}
                onChange={e => onUpdateEnv(key, e.target.value)}
              />
            </div>
            <Button variant="ghost" size="icon" onClick={() => onRemoveenv(key)}>
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
