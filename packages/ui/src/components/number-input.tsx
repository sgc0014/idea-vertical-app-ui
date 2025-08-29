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
}

const NumberInput = ({
  placeholder,
  className,
  required,
  value = 0,
  step = 1,
  min = -Infinity,
  max = Infinity,
  onChange,
}: NumberInputProps) => {
  const clamp = (val: number) => Math.min(Math.max(val, min), max);
  const handleValueChange = (newValue: number) => {
    if (typeof newValue === "number" && !isNaN(newValue)) {
      onChange?.(clamp(Number(newValue.toFixed(2))));
    }
  };

  return (
    <div className="relative flex items-center">
      <div className="relative w-full flex items-center focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:border-none rounded-md">
        <button
          type="button"
          className="absolute left-0 px-2 h-10 rounded-l-md z-10 text-text"
          onClick={(e) => {
            const input = e.currentTarget
              .nextElementSibling as HTMLInputElement;
            if (input) {
              const currentValue = parseFloat(input.value) || 0;
              const rounded =
                Math.round((currentValue + Number.EPSILON) * 100) / 100;
              const newValue = clamp(rounded - step);
              input.value = newValue.toFixed(2).toString();
              input.dispatchEvent(new Event("change", { bubbles: true }));
              handleValueChange(newValue);
            }
          }}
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
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => handleValueChange(parseFloat(e.target.value) || 0)}
        />
        <button
          type="button"
          className="absolute right-0 px-2 h-10 rounded-r-md z-10 text-text"
          onClick={(e) => {
            const input = e.currentTarget
              .previousElementSibling as HTMLInputElement;
            if (input) {
              const currentValue = parseFloat(input.value) || 0;
              const rounded =
                Math.round((currentValue + Number.EPSILON) * 100) / 100;
              const newValue = clamp(rounded + step);
              input.value = newValue.toFixed(2).toString();
              input.dispatchEvent(new Event("change", { bubbles: true }));
              handleValueChange(newValue);
            }
          }}
        >
          <span className="sr-only">Increase</span>
          <PlusSvg />
        </button>
      </div>
    </div>
  );
};

export default NumberInput;
