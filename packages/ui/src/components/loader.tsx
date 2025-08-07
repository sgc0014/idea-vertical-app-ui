import DynamicLoaderSvg from "../public/images/loaderSvg"
interface LoaderSvgProps {
  size?: number;
  strokeWidth?: number;
}


// Create a wrapper component that passes down props
const Loader: React.FC<LoaderSvgProps> = (props) => {
  return <DynamicLoaderSvg {...props} />;
};

export default Loader;
