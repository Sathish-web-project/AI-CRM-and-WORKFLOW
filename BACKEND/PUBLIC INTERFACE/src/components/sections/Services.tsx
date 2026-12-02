import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const services = [
  { num: '01', title: 'Website Development', desc: 'Custom, high-performance websites built from scratch with modern technologies to ensure speed, security, and scalability.', img: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=600&auto=format&fit=crop' },
  { num: '02', title: 'Full-Stack Applications', desc: 'Complex web applications engineered with robust backend architecture and reactive frontend interfaces.', img: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=600&auto=format&fit=crop' },
  { num: '03', title: 'UI/UX Design', desc: 'Intuitive and beautiful interfaces designed with a deep understanding of user behavior and business goals.', img: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?q=80&w=600&auto=format&fit=crop' },
  { num: '04', title: 'E-Commerce', desc: 'High-conversion online stores with seamless checkout experiences and comprehensive inventory management.', img: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=600&auto=format&fit=crop' },
  { num: '05', title: 'AI Web Applications', desc: 'Next-generation applications powered by artificial intelligence, machine learning, and advanced automation.', img: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=600&auto=format&fit=crop' },
  { num: '06', title: 'Business Solutions', desc: 'Custom internal tools, dashboards, and BMS systems designed to streamline your business operations.', img: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=600&auto=format&fit=crop' },
];

export const Services = () => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    if (hoveredIndex !== null) {
      window.addEventListener('mousemove', handleMouseMove);
    }
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [hoveredIndex]);

  return (
    <section id="services" style={{ padding: '10vh 0', position: 'relative' }}>
      <div className="container">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ marginBottom: '4rem' }}
        >
          <div className="eyebrow" style={{ marginBottom: '1rem' }}>Expertise</div>
          <h2>WHAT WE BUILD</h2>
        </motion.div>

        <div className="services-list" style={{ borderTop: '1px solid var(--border-color)' }}>
          {services.map((service, index) => (
            <motion.div 
              key={index}
              className="service-item"
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              style={{
                padding: '2.5rem 0',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'flex-start',
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden',
              }}
              data-cursor="EXPLORE"
            >
              <motion.div 
                animate={{ 
                  color: hoveredIndex === index ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  x: hoveredIndex === index ? 20 : 0
                }}
                transition={{ duration: 0.3 }}
                style={{ fontSize: '1.5rem', fontWeight: 500, width: '100px', flexShrink: 0 }}
              >
                {service.num}
              </motion.div>
              
              <div style={{ flexGrow: 1 }}>
                <motion.h3 
                  animate={{ 
                    x: hoveredIndex === index ? 20 : 0,
                    color: hoveredIndex === index ? 'var(--text-primary)' : 'var(--text-secondary)'
                  }}
                  transition={{ duration: 0.3 }}
                  style={{ marginBottom: hoveredIndex === index ? '1rem' : '0' }}
                >
                  {service.title}
                </motion.h3>
                
                <AnimatePresence>
                  {hoveredIndex === index && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{ maxWidth: '600px', x: 20, color: 'var(--text-secondary)' }}
                    >
                      {service.desc}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Floating Image Preview (Desktop Only) */}
      <AnimatePresence>
        {hoveredIndex !== null && window.innerWidth > 768 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ 
              opacity: 1, 
              scale: 1,
              x: mousePos.x + 20,
              y: mousePos.y - 150
            }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', damping: 20, stiffness: 100 }}
            style={{
              position: 'fixed',
              top: 0, left: 0,
              width: '320px',
              height: '240px',
              pointerEvents: 'none',
              zIndex: 90,
              borderRadius: '8px',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          >
            <img 
              src={services[hoveredIndex].img} 
              alt={services[hoveredIndex].title} 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
