"use client";
type InputProps = React.InputHTMLAttributes<HTMLInputElement>;
const Input: React.FC<InputProps> = (props) => {
  return (
    <>
      <input
        {...props}
        className={`w-full input input-bordered rounded-lg input-sm sm:input-md ${props.className}`}
      />
    </>
  );
};

export default Input;
