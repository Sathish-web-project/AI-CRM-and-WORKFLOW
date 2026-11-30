import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

const projects = [
  {
    title: 'AI CRM',
    desc: 'AI-powered customer relationship platform.',
    tags: ['AI', 'MERN', 'Automation'],
    img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop',
  },
  {
    title: 'INSIGHTIQ',
    desc: 'AI business intelligence dashboard.',
    tags: ['React', 'Python', 'Data Viz'],
    img: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop',
  },
  {
    title: 'SMART CITY',
    desc: 'Civic issue management platform.',
    tags: ['Next.js', 'PostgreSQL', 'Maps'],
    img: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?q=80&w=1200&auto=format&fit=crop',
  },
];

export const SelectedWork = () => {
  return (
    <section id="work" style={{ padding: '10vh 0', backgroundColor: 'var(--bg-secondary)' }}>
      <div className="container">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ marginBottom: '4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}
        >
          <div>
            <div className="eyebrow" style={{ marginBottom: '1rem' }}>Portfolio</div>
            <h2>SELECTED WORK</h2>
          </div>
        </motion.div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6rem' }}>
          {projects.map((project, idx) => (
            <motion.div 
              key={idx}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.6 }}
              className="project-panel group"
              style={{ position: 'relative', cursor: 'pointer' }}
              data-cursor="VIEW"
            >
              <div style={{ overflow: 'hidden', borderRadius: '12px', marginBottom: '1.5rem', position: 'relative' }}>
                <motion.img 
                  src={project.img} 
                  alt={project.title}
                  style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '16/9', objectFit: 'cover' }}
                  whileHover={{ scale: 1.04 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                />
                <div 
                  className="project-overlay"
                  style={{ 
                    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', 
                    background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                    opacity: 0, transition: 'opacity 0.4s ease' 
                  }} 
                />
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {project.title}
                  </h3>
                  <p style={{ marginBottom: '1rem' }}>{project.desc}</p>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {project.tags.map(tag => (
                      <span key={tag} style={{ padding: '4px 12px', border: '1px solid var(--border-color)', borderRadius: '100px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div style={{ padding: '1rem', background: 'var(--border-color)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="project-arrow">
                  <ArrowUpRight size={24} color="var(--accent-primary)" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
