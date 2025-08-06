import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import * as React from 'react';

interface CustomDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  showOverlay?: boolean;
  position?: 'left' | 'right';
  width?: string;
  className?: string;
}

const CustomDrawer = ({
  isOpen,
  onClose,
  children,
  showOverlay = false,
  position = 'right',
  width = '500px',
  className,
}: CustomDrawerProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {showOverlay && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0 }}
              className="fixed inset-0 bg-black/30 z-50 transition-opacity"
              onClick={onClose}
              aria-hidden="true"
            />
          )}
          <motion.div
            initial={{ x: position === 'right' ? '100%' : '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: position === 'right' ? '100%' : '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className={cn(
              'fixed top-0 h-full bg-background-second shadow-lg z-50',
              position === 'right' ? 'right-0' : 'left-0',
              className
            )}
            style={{ width }}
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CustomDrawer;
