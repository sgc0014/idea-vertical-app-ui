const AgentSvg = ({ width = 64, height = 64, animate = false, ...props }) => {
  const animationStyle = animate
    ? {
        animation: "moveEyes 3s ease-in-out infinite"
      }
    : {};

  return (
    <svg width={width} height={height} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <rect x="12.0182" y="19.333" width="39" height="26" rx="4" fill="url(#paint0_linear_3734_46825)" />
      <path
        d="M19.0527 19.49H43.9908C50.57 19.49 53.0439 21.305 53.9739 24.0665C52.9055 19.4526 48.7704 16.0137 43.8315 16.0137H19.2119C14.2731 16.0137 10.1379 19.4526 9.07068 24.0665C10.0007 21.305 12.4745 19.49 19.0538 19.49H19.0527Z"
        fill="url(#paint1_linear_3734_46825)"
      />
      <path
        d="M50.5947 22.0946C50.2379 17.9377 46.0791 16 41.4127 16H44.6906C50.4604 16 55.1378 20.4803 55.1378 26.0072L54.9182 37.3563C54.9182 42.8033 51.742 44.9684 42.1614 44.496C46.1198 43.6127 48.7383 43.8231 50.3029 38.4452C50.8028 36.729 51.3203 30.5511 50.5958 22.0935L50.5947 22.0946Z"
        fill="url(#paint2_linear_3734_46825)"
      />
      <path
        d="M12.5431 22.0947C12.8999 17.9377 17.0587 16 21.7252 16H18.4472C12.6775 16 8 20.4803 8 26.0073L8.2196 37.3565C8.2196 42.8035 11.3958 44.9687 20.9764 44.4963C17.018 43.6129 14.3996 43.8234 12.8349 38.4454C12.335 36.7292 11.8175 30.5512 12.542 22.0936L12.5431 22.0947Z"
        fill="url(#paint3_linear_3734_46825)"
      />
      <path
        d="M44.3961 44.423H18.7421C11.974 44.423 9.42988 42.5564 8.47241 39.7158C9.57152 44.4614 13.8252 47.9992 18.9046 47.9992H44.2325C49.313 47.9992 53.5667 44.4614 54.6647 39.7158C53.7083 42.5564 51.1631 44.423 44.395 44.423H44.3961Z"
        fill="url(#paint4_linear_3734_46825)"
      />
      <style jsx>{`
        @keyframes moveEyes {
          0%,
          100% {
            transform: translateX(0);
          }
          25% {
            transform: translateX(2px);
          }
          50% {
            transform: translateX(0);
          }
          75% {
            transform: translateX(-2px);
          }
        }
      `}</style>
      <g style={animationStyle}>
        <path
          d="M25.4184 30.6667C25.4184 33.244 23.926 35.3333 22.085 35.3333C20.2441 35.3333 18.7517 33.244 18.7517 30.6667C18.7517 29.9494 18.8673 29.2699 19.0738 28.6627C19.2101 29.053 19.5814 29.333 20.0182 29.333C20.5705 29.333 21.0182 28.8853 21.0182 28.333C21.0182 27.7807 20.5705 27.333 20.0182 27.333C19.9143 27.333 19.8141 27.3489 19.7199 27.3783C20.3237 26.527 21.1604 26 22.085 26C23.926 26 25.4184 28.0893 25.4184 30.6667Z"
          fill="url(#paint5_linear_3734_46825)"
        />
        <path
          d="M44.6667 30.6667C44.6667 33.244 43.1743 35.3333 41.3333 35.3333C39.4924 35.3333 38 33.244 38 30.6667C38 29.9494 38.1156 29.2699 38.3221 28.6627C38.4584 29.053 38.8297 29.333 39.2665 29.333C39.8188 29.333 40.2665 28.8853 40.2665 28.333C40.2665 27.7807 39.8188 27.333 39.2665 27.333C39.1626 27.333 39.0624 27.3489 38.9682 27.3783C39.572 26.527 40.4087 26 41.3333 26C43.1743 26 44.6667 28.0893 44.6667 30.6667Z"
          fill="url(#paint6_linear_3734_46825)"
        />
      </g>
      <defs>
        <linearGradient id="paint0_linear_3734_46825" x1="31.5182" y1="43.833" x2="31.5182" y2="45.333" gradientUnits="userSpaceOnUse">
          <stop stop-color="white" />
          <stop offset="1" stop-color="#DFDFDF" />
        </linearGradient>
        <linearGradient id="paint1_linear_3734_46825" x1="9.07068" y1="20.0401" x2="53.9728" y2="20.0401" gradientUnits="userSpaceOnUse">
          <stop stop-color="#1BCCFE" />
          <stop offset="1" stop-color="#4E22FF" />
        </linearGradient>
        <linearGradient id="paint2_linear_3734_46825" x1="48.2752" y1="16" x2="48.2752" y2="44.5483" gradientUnits="userSpaceOnUse">
          <stop stop-color="#1BCCFE" />
          <stop offset="1" stop-color="#4E22FF" />
        </linearGradient>
        <linearGradient id="paint3_linear_3734_46825" x1="14.8626" y1="16" x2="14.8626" y2="44.5486" gradientUnits="userSpaceOnUse">
          <stop stop-color="#4E22FF" />
          <stop offset="1" stop-color="#1BCCFE" />
        </linearGradient>
        <linearGradient id="paint4_linear_3734_46825" x1="8.47241" y1="43.8564" x2="54.6658" y2="43.8564" gradientUnits="userSpaceOnUse">
          <stop offset="0.005" stop-color="#1BCCFE" />
          <stop offset="0.4" stop-color="#4E22FF" />
          <stop offset="0.6" stop-color="#4E22FF" />
          <stop offset="1" stop-color="#1BCCFE" />
        </linearGradient>
        <linearGradient id="paint5_linear_3734_46825" x1="19.0455" y1="27.9512" x2="25.292" y2="33.1634" gradientUnits="userSpaceOnUse">
          <stop stop-color="#4E22FF" />
          <stop offset="1" stop-color="#1BCCFE" />
        </linearGradient>
        <linearGradient id="paint6_linear_3734_46825" x1="38.2938" y1="27.9512" x2="44.5403" y2="33.1634" gradientUnits="userSpaceOnUse">
          <stop stop-color="#4E22FF" />
          <stop offset="1" stop-color="#1BCCFE" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export default AgentSvg;
