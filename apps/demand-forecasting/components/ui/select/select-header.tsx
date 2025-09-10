import React from 'react';

const SelectHeader = ({header}: {header: string}) => {
  return (
    <div className="p-2 border-b border-gray-200 w-full">
      {header}
    </div>
  );
};

export default SelectHeader;