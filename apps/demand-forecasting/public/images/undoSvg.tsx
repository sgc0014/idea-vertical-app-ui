const UndoSvg = ({ width = 20, height = 20, ...props }) => {
  return (
    <svg width={width} height={height} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M2.5 5.83594V10.8359H7.5" stroke="currentColor" strokeWidth="1.6625" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M17.5 14.1641C17.5 12.1749 16.7098 10.2673 15.3033 8.86076C13.8968 7.45424 11.9891 6.66406 10 6.66406C8.15427 6.66594 6.37404 7.34836 5 8.58073L2.5 10.8307"
        stroke="currentColor"
        strokeWidth="1.66667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default UndoSvg;
