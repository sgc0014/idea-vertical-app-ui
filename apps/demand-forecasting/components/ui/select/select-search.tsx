import React from "react";
import SearchComponent from "@/components/ui/search-component";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SelectSearch = ({ value, onChange, placeholder = "" }: Props) => {
  return (
    <SearchComponent
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="border-b border-gray-200 w-full"
      inputClassName="border-none w-full"
      iconClassName="h-4 w-4"
    />
  );
};

export default SelectSearch;
