import React from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  showPassword: boolean;
  clickHandler: () => void;
}

const EyePasswordComponent = ({ showPassword, clickHandler }: Props) => {
  return (
    <Button
      variant="link"
      type="button"
      onClick={clickHandler}
      className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300"
    >
      {showPassword ? (
        <EyeIcon className="h-5 w-5 text-black dark:text-white" />
      ) : (
        <EyeOffIcon className="h-5 w-5 text-black dark:text-white" />
      )}
    </Button>
  );
};

export default EyePasswordComponent;
