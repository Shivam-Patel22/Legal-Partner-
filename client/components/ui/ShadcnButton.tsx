import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F9692] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-[#4F9692] text-white shadow-sm hover:bg-[#3f7d7a] active:translate-y-[1px]',
        destructive:
          'bg-[#DC2626] text-white shadow-sm hover:bg-[#B91C1C]',
        outline:
          'border border-[#4F9692]/35 bg-white text-[#151515] shadow-xs hover:border-[#4F9692] hover:bg-[#4F9692] hover:text-white',
        secondary:
          'bg-[#F4EFE7] text-[#151515] border border-[#DCD8D1] hover:bg-[#EFEBE5]',
        ghost:
          'text-[#151515] hover:bg-[#F4EFE7] hover:text-[#4F9692]',
        link:
          'text-[#4F9692] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-lg px-3.5 text-xs',
        lg: 'h-10 rounded-lg px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ShadcnButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const ShadcnButton = React.forwardRef<HTMLButtonElement, ShadcnButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
ShadcnButton.displayName = 'ShadcnButton';

export { ShadcnButton, buttonVariants };
