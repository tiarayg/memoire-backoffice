import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { InputField, type InputFieldProps } from './InputField';

export interface PasswordInputProps
  extends Omit<InputFieldProps, 'type' | 'rightElement'> {
  visible?: boolean;
  onToggleVisible?: () => void;
  hideToggle?: boolean;
  showLabel?: string;
  hideLabel?: string;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  icon = <Lock className="w-4 h-4" />,
  visible: controlledVisible,
  onToggleVisible,
  hideToggle = false,
  showLabel = 'Show password',
  hideLabel = 'Hide password',
  ...rest
}) => {
  const [internalVisible, setInternalVisible] = useState(false);
  const isControlled = controlledVisible !== undefined;
  const isVisible = isControlled ? controlledVisible : internalVisible;

  const handleToggle = () => {
    if (onToggleVisible) {
      onToggleVisible();
    } else {
      setInternalVisible((prev) => !prev);
    }
  };

  return (
    <InputField
      type={isVisible ? 'text' : 'password'}
      icon={icon}
      rightElement={
        hideToggle ? undefined : (
          <button
            type="button"
            onClick={handleToggle}
            aria-label={isVisible ? hideLabel : showLabel}
            aria-pressed={isVisible}
            className="text-[#64617E] hover:text-[#292747] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7967AA] rounded-sm cursor-pointer flex items-center"
          >
            {isVisible ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        )
      }
      {...rest}
    />
  );
};
