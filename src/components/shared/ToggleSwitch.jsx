"use client";

import { Switch } from "@headlessui/react";

export default function ToggleSwitch({
  checked = false,
  onChange,
  label,
  description,
  name,
  disabled = false,
  danger = false,
  size = "md",
}) {
  const trackSize = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const thumbSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const translateOn = size === "sm" ? "translate-x-4.5" : "translate-x-6";
  const activeBg = danger ? "bg-error" : "bg-primary";

  return (
    <div className="flex items-center justify-between gap-3">
      {name && (
        <input type="hidden" name={name} value={checked ? "true" : "false"} />
      )}
      {(label || description) && (
        <div className="min-w-0 flex-1">
          {label && (
            <span className="block text-xs font-bold text-on-surface leading-snug">
              {label}
            </span>
          )}
          {description && (
            <span className="block text-[11px] text-on-surface-variant mt-0.5">
              {description}
            </span>
          )}
        </div>
      )}
      <Switch
        checked={Boolean(checked)}
        onChange={onChange}
        disabled={disabled}
        className={`${
          checked ? activeBg : "bg-surface-container-highest"
        } relative inline-flex ${trackSize} shrink-0 cursor-pointer items-center rounded-full border border-outline/20 transition-colors duration-200 focus:outline-none disabled:opacity-50`}
      >
        <span
          className={`${
            checked ? translateOn : "translate-x-1"
          } inline-block ${thumbSize} transform rounded-full bg-white shadow-sm transition-transform duration-200`}
        />
      </Switch>
    </div>
  );
}
