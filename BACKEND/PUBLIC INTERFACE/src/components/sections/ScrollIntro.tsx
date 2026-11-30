import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export const ScrollIntro = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const x1 = useTransform(scrollYProgress, [0, 1], ["0%", "-20%"]);
  const x2 = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.4, 0.6, 1], [0.2, 1, 1, 0.2]);
  const blur = useTransform(scrollYProgress, [0, 0.5, 1], ["blur(10px)", "blur(0px)", "blur(10px)"]);

  return (
    <section ref={containerRef} style={{ padding: '15vh 0', overflow: 'hidden' }}>
      <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        
        <motion.div style={{ opacity, filter: blur, width: '100%', textAlign: 'center' }}>
          <motion.h2 
            style={{ 
              x: x1, 
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
              marginBottom: '1rem'
            }}
          >
            YOUR WEBSITE ISN'T
          </motion.h2>
          
          <motion.h2 
            style={{ 
              x: x2, 
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap'
            }}
          >
            JUST A WEBSITE.
          </motion.h2>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20%" }}
          transition={{ duration: 0.8 }}
          style={{ marginTop: '10vh', textAlign: 'center' }}
        >
          <h2 style={{ color: 'var(--accent-primary)' }}>IT'S YOUR FIRST IMPRESSION.</h2>
        </motion.div>
        
      </div>
    </section>
  );
};
