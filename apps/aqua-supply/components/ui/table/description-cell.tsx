import DescriptionCard from "@/components/ui/table/description-card";
import { useEffect, useRef, useState } from "react";

function DescriptionCell({ value }: { value: string }) {
  const [isTruncated, setIsTruncated] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const descriptionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (descriptionRef.current) {
      const { scrollWidth, clientWidth } = descriptionRef.current;
      setIsTruncated(scrollWidth > clientWidth);
    }
  }, [value]);

  return (
    <div className="relative">
      <div className="text-sm text-text max-w-[300px] truncate"
           ref={descriptionRef}
           onMouseEnter={() => setShowFullDescription(true)}
           onMouseLeave={() => setShowFullDescription(false)}>
        {value}
      </div>
      {isTruncated && showFullDescription && <DescriptionCard content={value} />}
    </div>
  );
}

export default DescriptionCell;