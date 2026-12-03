import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

interface AutocompleteInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  quickChips?: string[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  autoUpperCase?: boolean;
  helperText?: string;
  emptyDropdownMessage?: string;
}

export const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
  id,
  label,
  value,
  onChange,
  options,
  quickChips,
  placeholder,
  disabled = false,
  required = false,
  autoUpperCase = false,
  helperText,
  emptyDropdownMessage,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    const unique = Array.from(new Set(options.filter(Boolean)));
    if (!q) return unique.slice(0, 25);
    return unique
      .filter((opt) => opt.toLowerCase().includes(q))
      .slice(0, 25);
  }, [options, value]);

  const chipList = useMemo(() => {
    if (quickChips && quickChips.length > 0) return quickChips;
    return options.slice(0, 5);
  }, [quickChips, options]);

  const handleInputChange = (next: string) => {
    onChange(autoUpperCase ? next.toUpperCase() : next);
    setOpen(true);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-semibold tracking-wide text-[#CCD6F6]">
          {label}
          {required && <span className="ml-1 text-[#64FFDA]">*</span>}
        </label>
        {options.length > 0 && (
          <span className="text-[11px] text-[#8892B0] tabular-nums">{options.length} saved</span>
        )}
      </div>

      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          value={value}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            if (!disabled) setOpen(true);
          }}
          onChange={(e) => handleInputChange(e.target.value)}
          className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] px-3.5 pr-20 text-base font-semibold text-[#1a1a1a] placeholder-[#6e6b53] shadow-inner transition focus:border-[#64FFDA] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {value && !disabled && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(true);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#4a4a3a] hover:bg-black/10"
              aria-label={`Clear ${label}`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {!disabled && options.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#4a4a3a] hover:bg-black/10"
              aria-label={`Toggle ${label} suggestions`}
            >
              <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Inline Helper Reminder */}
      {helperText && (
        <p className="mt-1.5 text-[11px] leading-snug text-[#8892B0]">{helperText}</p>
      )}

      {/* Quick-select chips for fast thumb entry */}
      {!disabled && chipList.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {chipList.map((chip) => {
            const isSelected = value.trim().toLowerCase() === chip.toLowerCase();
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  onChange(autoUpperCase ? chip.toUpperCase() : chip);
                  setOpen(false);
                }}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition active:scale-[0.97] ${
                  isSelected
                    ? 'bg-[#64FFDA] text-[#0A192F]'
                    : 'border border-[#1E3A5F] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/50'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      )}

      {/* Searchable dropdown list */}
      {open && !disabled && (filtered.length > 0 || (value.trim().length > 0 && Boolean(emptyDropdownMessage))) && (
        <div
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-[#64FFDA]/40 bg-[#0F2342] p-1.5 shadow-2xl"
          role="listbox"
        >
          {filtered.length > 0 ? (
            filtered.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(autoUpperCase ? option.toUpperCase() : option);
                  setOpen(false);
                }}
                className="flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#E6F1FF] transition hover:bg-[#64FFDA]/15 hover:text-[#64FFDA]"
              >
                <span className="truncate">{option}</span>
                {value.trim().toLowerCase() === option.toLowerCase() && (
                  <span className="text-xs font-bold text-[#64FFDA]">Selected</span>
                )}
              </button>
            ))
          ) : (
            <div className="px-3 py-2.5 text-xs leading-relaxed text-[#CCD6F6]">
              <p className="font-semibold text-[#FFF9C4]">No matching name found</p>
              <p className="mt-0.5 text-[#8892B0]">{emptyDropdownMessage}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
