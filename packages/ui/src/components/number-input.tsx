import { Input } from "../components/input";
import MinusSvg from "../public/images/minusSvg";
import PlusSvg from "../public/images/plusSvg";

interface NumberInputProps {
  placeholder?: string;
  className?: string;
  required?: boolean;
  value?: number;
  step?: number;
  min?: number;
  max?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}

const NumberInput = ({
  placeholder,
  className,
  required,
  value = 0,
  step = 1,
  min = 0,
  max = Infinity,
  onChange,
  disabled = false,
}: NumberInputProps) => {
  const effectiveMin = Math.max(0, min);
  const effectiveStep = Math.max(1, Math.floor(step));
  const clamp = (val: number) =>
    Math.min(Math.max(Math.floor(val), effectiveMin), max);
  const normalizedValue = clamp(value);
  const handleValueChange = (newValue: number) => {
    if (typeof newValue === "number" && !isNaN(newValue)) {
      onChange?.(clamp(newValue));
    }
  };

  return (
    <div className="relative flex items-center">
      <div className="relative w-full flex items-center focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:border-none rounded-md">
        <button
          type="button"
          className="absolute left-0 px-2 h-10 rounded-l-md z-10 text-text"
          onClick={(e) => {
            if (!disabled) {
              const input = e.currentTarget
                .nextElementSibling as HTMLInputElement;
              if (input) {
                const currentValue = parseFloat(input.value) || 0;
                const newValue = clamp(currentValue - effectiveStep);
                input.value = newValue.toString();
                input.dispatchEvent(new Event("change", { bubbles: true }));
                handleValueChange(newValue);
              }
            }
          }}
          disabled={disabled}
        >
          <span className="sr-only">Decrease</span>
          <MinusSvg />
        </button>
        <Input
          type="number"
          placeholder={placeholder || "0"}
          className={`px-10 text-center focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-none focus-within:border-none no-spinner ${
            className || ""
          }`}
          required={required}
          value={normalizedValue}
          min={min}
          max={max}
          step={effectiveStep}
          onChange={(e) => {
            if (!disabled) {
              const parsed = Number.parseInt(e.target.value, 10);
              handleValueChange(Number.isNaN(parsed) ? effectiveMin : parsed);
            }
          }}
          disabled={disabled}
        />
        <button
          type="button"
          className="absolute right-0 px-2 h-10 rounded-r-md z-10 text-text"
          onClick={(e) => {
            if (!disabled) {
              const input = e.currentTarget
                .previousElementSibling as HTMLInputElement;
              if (input) {
                const currentValue = parseFloat(input.value) || 0;
                const newValue = clamp(currentValue + effectiveStep);
                input.value = newValue.toString();
                input.dispatchEvent(new Event("change", { bubbles: true }));
                handleValueChange(newValue);
              }
            }
          }}
          disabled={disabled}
        >
          <span className="sr-only">Increase</span>
          <PlusSvg />
        </button>
      </div>
    </div>
  );
};

export default NumberInput;
