import React from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export const About = () => {
  const { scrollYProgress } = useScroll();
  const x1 = useTransform(scrollYProgress, [0.3, 0.6], ["0%", "-10%"]);

  return (
    <section id="about" style={{ padding: '15vh 0', overflow: 'hidden' }}>
      <div className="container">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ marginBottom: '2rem' }}
        >
          <div className="eyebrow" style={{ marginBottom: '1rem' }}>About Us</div>
          <h2>SMALL STUDIO.<br/>BIG DIGITAL IMPACT.</h2>
        </motion.div>
        
        <motion.p 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          style={{ maxWidth: '800px', fontSize: 'clamp(1.2rem, 3vw, 2rem)', lineHeight: 1.4, color: 'var(--text-secondary)', marginBottom: '5rem' }}
        >
          SR WEBWORKS creates modern digital experiences for businesses, startups, creators and organizations that want more than an ordinary website.
        </motion.p>

        {/* Horizontal interactive capability display */}
        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {['DESIGN', 'DEVELOP', 'DEPLOY', 'OPTIMIZE'].map((cap, idx, arr) => (
            <React.Fragment key={cap}>
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + idx * 0.1 }}
                style={{ fontSize: 'clamp(2rem, 4vw, 4rem)', fontWeight: 800, color: 'var(--text-primary)' }}
              >
                {cap}
              </motion.div>
              {idx < arr.length - 1 && (
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: '40px' }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4 + idx * 0.1, duration: 0.8 }}
                  style={{ height: '2px', background: 'var(--accent-primary)', flexShrink: 0 }}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
};
