"use client";

import { useState } from "react";

export default function GlareHover({
  children,
  glareColor = "#953918",
  glareOpacity = 0.25,
  className = "",
}) {
  const [coords, setCoords] = useState({ x: 50, y: 50, active: false });

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setCoords({ x, y, active: true });
      }}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: coords.active ? glareOpacity : 0,
          background: `radial-gradient(350px circle at ${coords.x}% ${coords.y}%, ${glareColor}, transparent 70%)`,
        }}
      />
    </div>
  );
}
