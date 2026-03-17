"use client";

import { useState, useRef, useEffect } from "react";
import { Search, ChevronDown, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface SearchItem {
  value: string; // The underlying ID or code to return
  label: string; // The primary text to display and search against
  subLabel?: string; // Optional secondary text (e.g. SKU and Name)
}

interface SearchComboBoxProps {
  items: SearchItem[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export function SearchComboBox({
  items,
  value,
  onChange,
  placeholder = "Search...",
  emptyMessage = "No results found",
  icon = <Search className="h-4 w-4" />,
  disabled = false,
}: SearchComboBoxProps) {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedItem = items.find((i) => i.value === value);
  const displayValue = selectedItem ? selectedItem.label : search;

  const filteredItems = items.filter((i) =>
    i.label.toLowerCase().includes(search.toLowerCase()) ||
    (i.subLabel && i.subLabel.toLowerCase().includes(search.toLowerCase())) ||
    i.value.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
        {icon}
      </div>
      <input
        type="text"
        placeholder={placeholder}
        value={displayValue}
        onChange={(e) => {
          setSearch(e.target.value);
          setIsOpen(true);
          if (value) {
            onChange("");
          }
        }}
        onFocus={() => {
          setIsOpen(true);
          if (value) {
            setSearch("");
            onChange("");
          }
        }}
        disabled={disabled}
        className="w-full h-12 pl-11 pr-10 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      />

      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground flex items-center gap-2">
        {value && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              setSearch("");
              setIsOpen(true);
            }}
            className="p-1 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen && !disabled ? "rotate-180" : ""}`} />
      </div>

      <AnimatePresence>
        {!value && isOpen && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 left-0 right-0 mt-2 max-h-[250px] overflow-y-auto rounded-xl bg-zinc-900 border border-white/10 shadow-2xl p-1 scrollbar-thin"
          >
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  onClick={() => {
                    onChange(item.value);
                    setSearch("");
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-left text-sm transition-colors group"
                >
                  <div className="h-8 w-8 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold group-hover:bg-primary group-hover:text-black transition-colors uppercase">
                    {item.label.charAt(0)}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium text-white truncate">{item.label}</span>
                    <span className="text-xs text-muted-foreground truncate">
                      {item.subLabel || item.value}
                    </span>
                  </div>
                </button>
              ))
            ) : (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-muted-foreground italic">{emptyMessage}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
