import * as Slider from '@radix-ui/react-slider';
import React from 'react';

interface RangeSliderProps {
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  step?: number;
  label?: string;
}

export const RangeSlider: React.FC<RangeSliderProps> = ({
  min,
  max,
  value,
  onChange,
  step = 1,
  label,
}) => {
  return (
    <div className="flex flex-col gap-2 py-2">
      {label && <label className="text-xs font-medium text-muted-foreground mb-1">{label}</label>}
      <Slider.Root
        className="relative flex items-center select-none touch-none w-full h-5"
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={val => onChange([val[0], val[1]])}
        minStepsBetweenThumbs={1}
      >
        <Slider.Track className="bg-gray-200 relative grow rounded-full h-1">
          <Slider.Range className="absolute bg-blue-600 rounded-full h-full" />
        </Slider.Track>
        <Slider.Thumb className="block w-5 h-5 bg-white border-2 border-blue-600 rounded-full shadow" />
        <Slider.Thumb className="block w-5 h-5 bg-white border-2 border-blue-600 rounded-full shadow" />
      </Slider.Root>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{min.toLocaleString()}</span>
        <span>{value[0].toLocaleString()}</span>
        <span>{value[1].toLocaleString()}</span>
        <span>{max.toLocaleString()}</span>
      </div>
    </div>
  );
};
