import React from "react";

export type ButtonType = "primary" | "default" | "dashed" | "link" | "text";
export type ButtonSize = "large" | "middle" | "small";

export interface ButtonProps {
  type?: ButtonType;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  danger?: boolean;
  block?: boolean;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

const sizeMap = {
  large: "btn-lg",
  middle: "btn-md",
  small: "btn-sm",
};

const typeMap = {
  primary: "btn-primary",
  default: "btn-default",
  dashed: "btn-dashed",
  link: "btn-link",
  text: "btn-text",
};

export function Button({
  type = "default",
  size = "middle",
  disabled = false,
  loading = false,
  danger = false,
  block = false,
  icon,
  children,
  onClick,
  className = "",
}: ButtonProps) {
  const classes = [
    "btn",
    typeMap[type],
    sizeMap[size],
    danger && "btn-danger",
    block && "btn-block",
    loading && "btn-loading",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={classes}
      disabled={disabled || loading}
      onClick={onClick}
    >
      {loading && <span className="btn-spinner" />}
      {icon && <span className="btn-icon">{icon}</span>}
      {children}
    </button>
  );
}

export default Button;
