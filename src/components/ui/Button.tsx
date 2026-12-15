import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#C6FF00] text-[#202124] hover:bg-[#D4FF33] active:bg-[#B2E600] border border-[#C6FF00] font-semibold',
  secondary:
    'bg-[#2C2D32] text-[#F5F5F5] hover:bg-[#36373D] border border-[#454545] font-medium',
  outline:
    'bg-transparent text-[#F5F5F5] hover:bg-[#2C2D32] hover:border-[#F5F5F5] border border-[#454545] font-medium',
  ghost:
    'bg-transparent text-[#A0A0A5] hover:text-[#F5F5F5] hover:bg-[#2C2D32] border border-transparent font-medium',
  danger:
    'bg-transparent text-[#FF4D4D] hover:bg-[#FF4D4D]/10 border border-[#FF4D4D]/60 font-medium',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-4 py-2 text-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </button>
  );
}
