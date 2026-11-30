import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

const steps = [
  { num: '01', title: 'DISCOVER', desc: 'Understand the business, audience, and core objectives.' },
  { num: '02', title: 'STRATEGIZE', desc: 'Define goals, architecture, and core functionality.' },
  { num: '03', title: 'DESIGN', desc: 'Create the visual experience and user interface.' },
  { num: '04', title: 'DEVELOP', desc: 'Build the product with clean, scalable code.' },
  { num: '05', title: 'TEST', desc: 'Validate performance, security, and usability.' },
  { num: '06', title: 'LAUNCH', desc: 'Deploy, monitor, and optimize for growth.' }
];

export const Process = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end center"]
  });

  const lineHeight = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  return (
    <section id="process" ref={containerRef} style={{ padding: '15vh 0', backgroundColor: 'var(--bg-secondary)' }}>
      <div className="container">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ marginBottom: '6rem' }}
        >
          <div className="eyebrow" style={{ marginBottom: '1rem' }}>Methodology</div>
          <h2>FROM IDEA &rarr;<br/>DIGITAL PRODUCT</h2>
        </motion.div>

        <div style={{ position: 'relative', maxWidth: '800px', margin: '0 auto' }}>
          {/* Animated vertical line */}
          <div style={{ position: 'absolute', left: '24px', top: 0, bottom: 0, width: '2px', background: 'var(--border-color)' }} />
          <motion.div style={{ position: 'absolute', left: '24px', top: 0, height: lineHeight, width: '2px', background: 'var(--accent-primary)', originY: 0 }} />

          {steps.map((step, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.6 }}
              style={{ position: 'relative', paddingLeft: '80px', paddingBottom: idx === steps.length - 1 ? '0' : '6rem' }}
            >
              {/* Dot */}
              <div style={{ position: 'absolute', left: '16px', top: '8px', width: '18px', height: '18px', borderRadius: '50%', background: 'var(--bg-secondary)', border: '2px solid var(--accent-primary)', zIndex: 2 }} />
              
              <div style={{ fontSize: '1.25rem', color: 'var(--accent-primary)', fontWeight: 600, marginBottom: '0.5rem' }}>{step.num} &mdash; {step.title}</div>
              <p style={{ fontSize: '1.5rem', color: 'var(--text-primary)', fontWeight: 400, maxWidth: '500px' }}>{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
