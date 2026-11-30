import React from 'react';
import { motion } from 'framer-motion';

const reasons = [
  { num: '01', title: 'DESIGN THAT STANDS OUT', desc: 'We don\'t build websites that look like everyone else\'s.' },
  { num: '02', title: 'ENGINEERING THAT SCALES', desc: 'Clean, maintainable and performance-focused development.' },
  { num: '03', title: 'BUSINESS-FIRST THINKING', desc: 'Every design decision should support your business goals.' },
  { num: '04', title: 'MODERN TECHNOLOGY', desc: 'Use current tools and technologies to build future-ready products.' },
  { num: '05', title: 'RESPONSIVE BY DEFAULT', desc: 'Every experience is designed for desktop, tablet and mobile.' }
];

export const WhyUs = () => {
  return (
    <section style={{ padding: '15vh 0' }}>
      <div className="container">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ marginBottom: '6rem' }}
        >
          <h2>WHY WORK<br/>WITH US?</h2>
        </motion.div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
          {reasons.map((reason, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: idx * 0.1 }}
              style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '3rem' }}
            >
              <h3 style={{ fontSize: 'clamp(2rem, 4vw, 3.5rem)', fontWeight: 700, marginBottom: '1rem', display: 'flex', gap: '1.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{reason.num} &mdash;</span> 
                {reason.title}
              </h3>
              <p style={{ fontSize: '1.25rem', maxWidth: '600px', marginLeft: 'clamp(4rem, 8vw, 7rem)' }}>
                {reason.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
