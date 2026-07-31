interface TextFieldProps {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  width?: number;
  mono?: boolean;
  type?: "number" | "text" | "date";
  error?: boolean;
}

export function TextField({ label, value, onChange, width = 100, mono = true, type = "number", error = false }: TextFieldProps) {
  return (
    <div>
      <label className="text-xs font-medium text-textSecondary">{label}</label>
      <input
        type={type}
        min={type === "number" ? "0" : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ width }}
        className={`block mt-1 rounded-[7px] border-[1.5px] ${error ? "border-negative" : "border-borderStrong"} bg-cardRaised px-2.5 py-2 text-sm text-textPrimary outline-none transition-all duration-200 hover:border-accent hover:shadow-input-hover focus:border-accent focus:shadow-input-focus ${mono ? "font-mono" : "font-sans"}`}
      />
    </div>
  );
}
