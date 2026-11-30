import React, { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import '../../index.css';

export const Hero = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });

  const y1 = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  // Webworks Grid Effect
  useEffect(() => {
    const grid = document.getElementById('webworks-grid');
    if (!grid) return;

    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const x = (clientX / window.innerWidth - 0.5) * 20;
      const y = (clientY / window.innerHeight - 0.5) * 20;
      
      grid.style.transform = `translate(${x}px, ${y}px) perspective(1000px) rotateX(${-y * 0.5}deg) rotateY(${x * 0.5}deg)`;
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <section ref={containerRef} style={{ position: 'relative', height: '100vh', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
      
      {/* Abstract Digital Composition Background */}
      <div 
        id="webworks-grid" 
        style={{
          position: 'absolute',
          top: '-10%', left: '-10%', right: '-10%', bottom: '-10%',
          backgroundImage: 'linear-gradient(var(--border-color) 1px, transparent 1px), linear-gradient(90deg, var(--border-color) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          opacity: 0.15,
          zIndex: -1,
          transition: 'transform 0.1s ease-out',
        }}
      />
      
      {/* Floating Elements for Parallax */}
      <motion.div style={{ position: 'absolute', top: '20%', right: '10%', width: '300px', height: '200px', border: '1px solid var(--border-color)', borderRadius: '8px', opacity: 0.2, y: y1 }} />
      <motion.div style={{ position: 'absolute', bottom: '10%', left: '15%', width: '150px', height: '150px', border: '1px solid var(--accent-primary)', borderRadius: '50%', opacity: 0.1, y: y2 }} />

      <div className="container" style={{ position: 'relative', zIndex: 10 }}>
        <motion.div style={{ opacity }}>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.5 }}
            className="eyebrow" 
            style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <span style={{ display: 'inline-block', width: '8px', height: '8px', background: 'var(--accent-primary)', borderRadius: '50%' }}></span>
            SR WEBWORKS — DIGITAL DEVELOPMENT STUDIO
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.7, ease: [0.16, 1, 0.3, 1] }}
            style={{ marginBottom: '2rem' }}
          >
            WE BUILD<br/>
            <span style={{ color: 'var(--accent-secondary)' }}>DIGITAL</span><br/>
            EXPERIENCES.
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.9 }}
            style={{ maxWidth: '600px', marginBottom: '3rem', fontSize: '1.25rem' }}
          >
            Websites, web applications and digital experiences engineered to make your business stand out.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 2.1 }}
            style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}
          >
            <a href="#contact" className="btn-primary" data-cursor="START">
              Start a Project &rarr;
            </a>
            <a href="#work" className="btn-secondary" data-cursor="EXPLORE">
              Explore Our Work
            </a>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 2.5 }}
            style={{ marginTop: '4rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}
          >
            <span className="pulse-dot" style={{ display: 'inline-block', width: '6px', height: '6px', background: '#22c55e', borderRadius: '50%' }}></span>
            Currently accepting new projects
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
