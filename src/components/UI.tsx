import React from 'react';
import { motion, HTMLMotionProps } from 'motion/react';
import { cn } from '../lib/utils';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
  glow?: boolean;
  accentTop?: boolean;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className,
  hoverable = false,
  accentTop = false,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'entry p-6 relative',
        accentTop && 'entry-top',
        hoverable && 'transition-colors duration-150 hover:border-ink/30 cursor-pointer',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
};

interface HolographicButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const HolographicButton: React.FC<HolographicButtonProps> = ({
  children,
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  ...props
}) => {
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    outline: 'btn-quiet',
  };

  const sizes = {
    sm: 'px-4 py-2 text-xs',
    md: '',
    lg: 'px-7 py-3 text-base',
  };

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      className={cn(
        'inline-flex items-center justify-center gap-2',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
      ) : (
        children
      )}
    </motion.button>
  );
};

export const Divider: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('rule', className)} />
);

export const Badge: React.FC<{ children: React.ReactNode; tone?: 'default' | 'accent' | 'moss'; className?: string }> = ({
  children,
  tone = 'default',
  className,
}) => {
  const toneClass = tone === 'accent' ? 'tag-accent' : tone === 'moss' ? 'tag-moss' : 'tag';
  return <span className={cn(toneClass, className)}>{children}</span>;
};
