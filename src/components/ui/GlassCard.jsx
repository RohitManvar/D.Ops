import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function GlassCard({ children, className, delay = 0, noAnimation = false, ...props }) {
  
  const glassClasses = "bg-card border border-border";
  
  if (noAnimation) {
    return (
      <div className={cn("rounded-2xl", glassClasses, className)} {...props}>
        {children}
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn("rounded-2xl", glassClasses, className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}
