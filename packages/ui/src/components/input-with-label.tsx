import { Input } from "../components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/select/select";
import { Tooltip } from "../components/tooltip";
import { Switch } from "../components/switch";
import { Eye, EyeOff, Info } from "lucide-react";
import { useState } from "react";
import { MultiSelect } from "./multi-select";
import NumberInput from "./number-input";
import { Textarea } from "./textarea";

export type InputType =
  | "text"
  | "textarea"
  | "password"
  | "number"
  | "dropdown"
  | "multi_select"
  | "toggle"
  | "user_config_properties";
interface InputWithLabelProps {
  label: string;
  type: InputType;
  isRequired?: boolean;
  tooltip?: string;
  placeholder?: string;
  pattern?: string;
  options?: Array<{ label: string; value: string }>;
  className?: string;
  value?: any;
  onChange?: (value: any) => void;
  isDisabled?: boolean;
  showLabel?: boolean;
  min?: number;
  max?: number;
}

const InputWithLabel = ({
  label,
  type,
  isRequired = false,
  tooltip,
  placeholder,
  pattern,
  options,
  className,
  value,
  isDisabled,
  showLabel = true,
  onChange = () => {},
  min,
  max,
}: InputWithLabelProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const isFullHeight = className?.includes("h-full");

  const renderInput = () => {
    switch (type) {
      case "text":
      case "user_config_properties":
        return (
          <Input
            type="text"
            placeholder={placeholder || `Enter ${label.toLowerCase()}`}
            className={`bg-transparent ${className || ""}`}
            pattern={pattern}
            required={isRequired}
            value={value || ""}
            onChange={(e) => onChange?.(e.target.value)}
            min={min}
            max={max}
            disabled={isDisabled}
          />
        );
      case "password":
        return (
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder={placeholder || `Enter ${label.toLowerCase()}`}
              className={`bg-transparent pr-10 ${className || ""}`}
              pattern={pattern}
              required={isRequired}
              value={value || ""}
              onChange={(e) => onChange?.(e.target.value)}
              autoComplete="new-password"
              disabled={isDisabled}
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              onClick={() => setShowPassword(!showPassword)}
            >
              {!showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        );
      case "number":
        return (
          <NumberInput
            placeholder={placeholder}
            className={className + " bg-background-second"}
            required={isRequired}
            value={value}
            onChange={onChange}
            min={min}
            max={max}
            disabled={isDisabled}
          />
        );
      case "textarea":
        return (
          <Textarea
            placeholder={placeholder || `Enter ${label.toLowerCase()}`}
            className={`bg-transparent ${className || ""} ${isFullHeight ? "flex-1" : ""}`}
            required={isRequired}
            value={value || ""}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={isDisabled}
          />
        );
      case "dropdown":
        return (
          <Select
            required={isRequired}
            onValueChange={onChange}
            value={value || ""}
            disabled={isDisabled}
          >
            <SelectTrigger className={className || ""}>
              <SelectValue
                placeholder={`Select ${label.toLowerCase()}`}
                className="text-gray-500 placeholder:text-gray-500"
              />
            </SelectTrigger>
            <SelectContent>
              {options?.map((option) => (
                <SelectItem
                  className=""
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "multi_select":
        return (
          <MultiSelect
            options={
              options?.map((option) => ({
                label: option.label,
                value: option.value,
              })) || []
            }
            onValueChange={onChange}
            className={className}
            placeholder={placeholder || `Select ${label.toLowerCase()}`}
            maxCount={3}
            value={value}
            disabled={isDisabled}
          />
        );
      case "toggle":
        return (
          <Switch
            checked={value ?? false}
            onCheckedChange={onChange}
            disabled={isDisabled}
          />
        );
      default:
        return null;
    }
  };
  // For toggle type, render with label on the left and switch on the right
  if (type === "toggle") {
    return (
      <div className="flex items-center justify-between py-2">
        <div className="flex items-center gap-2">
          {showLabel && (
            <label className="text-sm font-medium text-text flex">
              {label}
              {isRequired && (
                <span className="text-error text-xl ml-0.5 leading-none">
                  *
                </span>
              )}
            </label>
          )}
          {tooltip && (
            <Tooltip message={<p>{tooltip}</p>}>
              <Info className="text-gray-500 w-4 h-4 hover:cursor-pointer hover:text-primary" />
            </Tooltip>
          )}
        </div>
        {renderInput()}
      </div>
    );
  }

  return (
    <div className={`${isFullHeight ? "flex flex-col h-full" : "space-y-2"}`}>
      <div className="flex items-center gap-2">
        {showLabel && (
          <label className="text-sm font-medium text-text flex">
            {label}
            {isRequired && (
              <span className="text-error text-xl ml-0.5 leading-none">*</span>
            )}
          </label>
        )}
        {tooltip && (
          <Tooltip message={<p>{tooltip}</p>}>
            <Info className="text-gray-500 w-4 h-4 hover:cursor-pointer hover:text-primary" />
          </Tooltip>
        )}
      </div>
      {renderInput()}
    </div>
  );
};

export default InputWithLabel;
