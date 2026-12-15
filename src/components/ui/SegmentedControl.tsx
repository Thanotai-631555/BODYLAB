interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidth = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={[
        'inline-flex items-center border border-[#454545] bg-[#1B1C1F] p-1 rounded-[2px] gap-1',
        fullWidth ? 'w-full' : 'max-w-full',
      ].join(' ')}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={[
              'whitespace-nowrap shrink-0 rounded-[2px] font-medium transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
              fullWidth ? 'flex-1' : '',
              size === 'sm'
                ? 'min-h-[38px] px-3 text-xs sm:text-sm'
                : 'min-h-[42px] px-4 text-sm',
              isActive
                ? 'bg-[#C6FF00] text-[#202124] font-semibold'
                : 'text-[#A0A0A5] hover:text-[#F5F5F5] hover:bg-[#2C2D32]',
            ].join(' ')}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
