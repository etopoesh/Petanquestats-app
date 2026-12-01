import React from "react";
import { PINE, BORDER, INK } from "../../constants";

export default function ChoiceButton({ selected, onClick, children, className = "", style = {}, ...props }) {
  return (
    <button
      {...props}
      onClick={onClick}
      className={`py-2.5 rounded-md font-bold text-sm border-2 ${className}`.trim()}
      style={{
        borderColor: selected ? PINE : BORDER,
        backgroundColor: selected ? PINE : "white",
        color: selected ? "white" : INK,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
