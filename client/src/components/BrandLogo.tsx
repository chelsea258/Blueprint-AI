import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export function BrandLogo({ className, size = 'md', showText = true }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-[23px]' : 'text-[20px]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={cn(iconSize, 'shrink-0')}
        aria-hidden="true"
      >
        <path
          d="M7 9.5C7 6.46 9.46 4 12.5 4H22C28.08 4 33 8.92 33 15C33 17.56 32.12 19.91 30.65 21.78C32.7 23.63 34 26.32 34 29.3C34 34.1 30.1 38 25.3 38H12.5C9.46 38 7 35.54 7 32.5V9.5Z"
          stroke="#6366F1"
          strokeWidth="2.4"
          fill="rgba(99,102,241,0.06)"
        />
        <path
          d="M13 11H21.2C24.29 11 26.8 13.02 26.8 15.5C26.8 17.98 24.29 20 21.2 20H13V11Z"
          stroke="#6366F1"
          strokeWidth="2"
        />
        <path
          d="M13 20H22.4C25.49 20 28 22.02 28 24.5C28 26.98 25.49 29 22.4 29H13V20Z"
          stroke="#6366F1"
          strokeWidth="2"
        />
        <path d="M18.5 11V29" stroke="#6366F1" strokeWidth="1.4" strokeDasharray="2 2" opacity="0.65" />
        <path d="M31.5 6L34.5 3.5M33 10L36.5 9.5" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
      </svg>
      {showText && (
        <span className={cn(textSize, 'font-semibold tracking-[-0.035em] text-ink')}>
          blueprint<span className="font-medium text-ink/90">ai</span>
        </span>
      )}
    </span>
  );
}
