"use client";

import { Fragment } from "react";
import {
  Listbox,
  ListboxButton,
  ListboxOptions,
  ListboxOption,
  Transition,
} from "@headlessui/react";
import { ChevronsUpDown, Check } from "lucide-react";

export default function StyledSelect({
  value,
  onChange,
  options = [],
  placeholder = "Select an option...",
  name,
  className = "",
  icon = null,
  menuPlacement = "bottom",
}) {
  const normalized = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );
  const selected = normalized.find((o) => o.value === value);
  const optionsPositionClass =
    menuPlacement === "top" ? "bottom-full mb-1.5" : "mt-1.5";

  return (
    <div className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <Listbox value={value} onChange={onChange}>
        <div className="relative">
          <ListboxButton className="relative w-full cursor-pointer rounded-xl bg-surface-container-lowest border border-outline/20 py-2.5 pl-3.5 pr-9 text-left text-xs sm:text-sm text-on-surface shadow-sm hover:border-primary/40 focus:border-primary focus:outline-none transition-colors">
            <span className="flex items-center gap-2 truncate font-medium">
              {icon && (
                <span className="shrink-0 text-on-surface-variant">{icon}</span>
              )}
              <span className="truncate">
                {selected ? selected.label : placeholder}
              </span>
            </span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5">
              <ChevronsUpDown className="h-4 w-4 text-on-surface-variant" />
            </span>
          </ListboxButton>

          <Transition
            as={Fragment}
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <ListboxOptions
              className={`absolute z-50 ${optionsPositionClass} max-h-60 w-full min-w-[140px] overflow-auto rounded-2xl bg-surface-container border border-outline/20 p-1.5 text-xs sm:text-sm shadow-2xl backdrop-blur-xl focus:outline-none`}
            >
              {normalized.map((opt) => (
                <ListboxOption
                  key={String(opt.value)}
                  value={opt.value}
                  className={({ focus, selected: isSel }) =>
                    `relative cursor-pointer select-none rounded-xl py-2 pl-9 pr-3 transition-colors ${
                      focus
                        ? "bg-primary/15 text-primary"
                        : isSel
                          ? "bg-surface-container-high text-on-surface font-semibold"
                          : "text-on-surface-variant"
                    }`
                  }
                >
                  {({ selected: isSel }) => (
                    <>
                      <span
                        className={`block truncate ${
                          isSel ? "font-bold text-on-surface" : "font-normal"
                        }`}
                      >
                        {opt.label}
                      </span>
                      {isSel && (
                        <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-primary">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </>
                  )}
                </ListboxOption>
              ))}
            </ListboxOptions>
          </Transition>
        </div>
      </Listbox>
    </div>
  );
}
