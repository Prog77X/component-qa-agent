import React, { useState } from "react";

export type InputSize = "large" | "middle" | "small";

export interface InputProps {
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
  size?: InputSize;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  allowClear?: boolean;
  maxLength?: number;
  showCount?: boolean;
  addonBefore?: React.ReactNode;
  addonAfter?: React.ReactNode;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onPressEnter?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  className?: string;
}

const sizeMap = {
  large: "input-lg",
  middle: "input-md",
  small: "input-sm",
};

export function Input({
  value: controlledValue,
  defaultValue,
  placeholder = "",
  disabled = false,
  size = "middle",
  prefix,
  suffix,
  allowClear = false,
  maxLength,
  showCount = false,
  addonBefore,
  addonAfter,
  onChange,
  onPressEnter,
  className = "",
}: InputProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? "");
  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : uncontrolledValue;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) setUncontrolledValue(e.target.value);
    onChange?.(e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") onPressEnter?.(e);
  };

  const handleClear = () => {
    if (!isControlled) setUncontrolledValue("");
    onChange?.({ target: { value: "" } } as React.ChangeEvent<HTMLInputElement>);
  };

  const inputEl = (
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      maxLength={maxLength}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      className={["input", sizeMap[size], className].filter(Boolean).join(" ")}
    />
  );

  return (
    <span className="input-wrapper">
      {addonBefore && <span className="input-addon-before">{addonBefore}</span>}
      {prefix && <span className="input-prefix">{prefix}</span>}
      {inputEl}
      {allowClear && value && (
        <span className="input-clear" onClick={handleClear} role="button">
          ×
        </span>
      )}
      {suffix && <span className="input-suffix">{suffix}</span>}
      {addonAfter && <span className="input-addon-after">{addonAfter}</span>}
      {showCount && maxLength != null && (
        <span className="input-count">
          {String(value).length}/{maxLength}
        </span>
      )}
    </span>
  );
}

export default Input;
