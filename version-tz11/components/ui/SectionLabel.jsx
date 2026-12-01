import React from "react";

export default function SectionLabel({ children, className = "" }) {
  return (
    <div className={`text-xs font-semibold uppercase tracking-wide mb-1.5 opacity-70 ${className}`.trim()}>
      {children}
    </div>
  );
}
