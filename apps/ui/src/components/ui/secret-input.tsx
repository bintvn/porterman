import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function SecretInput({ type, className, ...props }: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false);
  if (type !== 'password') return <input {...props} type={type} className={className} />;

  const Icon = visible ? EyeOffIcon : EyeIcon;
  return (
    <span className="relative block min-w-0">
      <input {...props} type={visible ? 'text' : 'password'} className={cn(className, 'pe-10')} />
      <button
        type="button"
        aria-label={visible ? 'Hide secret' : 'Show secret'}
        onClick={() => setVisible(!visible)}
        className="absolute inset-y-0 end-0 grid w-9 cursor-pointer place-items-center text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <Icon aria-hidden="true" className="size-4" />
      </button>
    </span>
  );
}
