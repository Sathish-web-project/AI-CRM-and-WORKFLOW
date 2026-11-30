import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const PageLoad = ({ onComplete }: { onComplete: () => void }) => {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 400); // Show SR
    const t2 = setTimeout(() => setStage(2), 900); // Show WEBWORKS
    const t3 = setTimeout(() => {
      setStage(3);
      setTimeout(onComplete, 500);
    }, 1500); // Hide loader and complete

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {stage < 3 && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'var(--bg-color)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', overflow: 'hidden' }}>
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={stage >= 1 ? { y: 0, opacity: 1 } : { y: 50, opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              style={{
                width: '64px', height: '64px',
                background: 'var(--text-primary)',
                color: 'var(--bg-color)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: '8px',
                fontWeight: 900,
                fontSize: '2rem',
                letterSpacing: '-0.05em'
              }}
            >
              SR
            </motion.div>
            
            <motion.div
              initial={{ width: 0, opacity: 0, x: -20 }}
              animate={stage >= 2 ? { width: 'auto', opacity: 1, x: 0 } : { width: 0, opacity: 0, x: -20 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              style={{
                fontWeight: 800,
                fontSize: '2.5rem',
                letterSpacing: '-0.02em',
                whiteSpace: 'nowrap'
              }}
            >
              WEBWORKS
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
