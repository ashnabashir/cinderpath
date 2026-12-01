import { type LabelHTMLAttributes, forwardRef } from 'react';
import { clsx } from 'clsx';

export const Label = forwardRef<
  HTMLLabelElement,
  LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => {
  return (
    <label
      ref={ref}
      className={clsx(
        'text-sm font-medium text-text-secondary',
        className
      )}
      {...props}
    />
  );
});

Label.displayName = 'Label';
