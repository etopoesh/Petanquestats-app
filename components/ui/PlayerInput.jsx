import React from "react";
import { BORDER } from "../../constants";

export default function PlayerInput({ value, onChange, placeholder, ...props }) {
  return (
    <input
      {...props}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full px-3 py-2 rounded-md border-2 bg-white text-sm"
      style={{ borderColor: BORDER }}
    />
  );
}
