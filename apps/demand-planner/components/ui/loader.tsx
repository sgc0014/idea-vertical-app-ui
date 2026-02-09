import React from 'react';
import dynamic from 'next/dynamic';

interface LoaderSvgProps {
  size?: number;
  strokeWidth?: number;
}

const DynamicLoaderSvg = dynamic<LoaderSvgProps>(
  () => import("../../public/images/loaderSvg"),
  { ssr: false }
);

// Create a wrapper component that passes down props
const Loader: React.FC<LoaderSvgProps> = (props) => {
  return <DynamicLoaderSvg {...props} />;
};

export default Loader;

