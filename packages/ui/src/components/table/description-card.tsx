import React from 'react';

interface DescriptionCardProps {
  content?: React.ReactNode;
}

const DescriptionCard = ({ content = '' }: DescriptionCardProps) => {
  return (
    <div className="absolute top-full left-0 p-2 bg-gray-50 text-gray-700 text-xs shadow-[0_0_10px_rgba(0,0,0,0.15)] rounded-md z-40">
      {content}
    </div>
  );
};

export default DescriptionCard;
