import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  wrapperClassName?: string;
  showLabelText?: boolean;
}

/**
 * Reusable password/secret input with built-in Show & Hide visibility toggle
 * styled to match the SR WEBWORKS dark forest-green design system.
 */
export default function PasswordInput({
  className = '',
  wrapperClassName = '',
  showLabelText = true,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative flex items-center ${wrapperClassName}`}>
      <input
        {...props}
        autoComplete={props.autoComplete || 'new-password'}
        type={visible ? 'text' : 'password'}
        className={`${className} ${showLabelText ? 'pr-20' : 'pr-10'}`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide secret / password' : 'Show secret / password'}
        className="absolute right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-card)]/90 border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/40 transition-colors cursor-pointer select-none"
      >
        {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        {showLabelText && <span>{visible ? 'Hide' : 'Show'}</span>}
      </button>
    </div>
  );
}
