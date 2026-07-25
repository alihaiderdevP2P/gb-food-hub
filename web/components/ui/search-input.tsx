import { Search } from "lucide-react";

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 rounded-full bg-[#f0f0f2] px-5 py-3 ${className ?? ""}`}>
      <Search size={18} className="text-brand-burnt" />
      <input
        className="w-full bg-transparent outline-none"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
