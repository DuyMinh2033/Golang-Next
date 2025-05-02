import React, { ButtonHTMLAttributes } from "react";

type ButtonPropsType = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "accent"
    | "info"
    | "success"
    | "warning"
    | "error";
};

const Button: React.FC<ButtonPropsType> = ({
  label,
  color = "primary",
  ...otherProps
}) => {
  return (
    <button className={`btn btn-soft btn-${color}`} {...otherProps}>
      {label}
    </button>
  );
};

export default Button;
