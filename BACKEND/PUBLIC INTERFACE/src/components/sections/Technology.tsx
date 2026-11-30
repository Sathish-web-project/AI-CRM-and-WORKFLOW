import React from 'react';
import { motion } from 'framer-motion';

const technologies = [
  'React', 'Next.js', 'JavaScript', 'TypeScript', 'Node.js', 
  'Express', 'Supabase', 'PostgreSQL', 'Java', 'Spring Boot', 
  'Vanilla CSS', 'Git', 'GitHub', 'AI APIs', 'Framer Motion'
];

export const Technology = () => {
  return (
    <section id="technology" style={{ padding: '10vh 0', backgroundColor: 'var(--bg-color)' }}>
      <div className="container">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ marginBottom: '4rem', textAlign: 'center' }}
        >
          <div className="eyebrow" style={{ marginBottom: '1rem' }}>Stack</div>
          <h2>BUILT WITH MODERN TECHNOLOGY</h2>
        </motion.div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', justifyContent: 'center', maxWidth: '900px', margin: '0 auto' }}>
          {technologies.map((tech, index) => (
            <motion.div
              key={tech}
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05, type: 'spring', damping: 15 }}
              whileHover={{ 
                scale: 1.1, 
                backgroundColor: 'var(--border-color)', 
                borderColor: 'var(--accent-primary)',
                boxShadow: '0 0 20px rgba(212, 139, 85, 0.2)'
              }}
              style={{
                padding: '1rem 2rem',
                borderRadius: '100px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'rgba(255,255,255,0.02)',
                fontSize: '1.125rem',
                fontWeight: 500,
                cursor: 'default',
                transition: 'all 0.3s ease'
              }}
            >
              {tech}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
