import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import '../../index.css';

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Services', href: '#services' },
    { name: 'Work', href: '#work' },
    { name: 'About', href: '#about' },
    { name: 'Process', href: '#process' },
  ];

  return (
    <>
      <motion.nav
        className="navbar"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          display: 'flex',
          justifyContent: 'center',
          padding: scrolled ? '1rem' : '2rem 5%',
          transition: 'padding 0.4s ease',
        }}
      >
        <div 
          className="nav-container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            maxWidth: scrolled ? '1200px' : '1440px',
            background: scrolled ? 'rgba(10, 10, 10, 0.7)' : 'transparent',
            backdropFilter: scrolled ? 'blur(12px)' : 'none',
            border: scrolled ? '1px solid var(--border-color)' : '1px solid transparent',
            borderRadius: scrolled ? '100px' : '0',
            padding: scrolled ? '0.75rem 2rem' : '0',
            boxShadow: scrolled ? '0 10px 30px rgba(0,0,0,0.5)' : 'none',
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div className="logo" style={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.02em' }}>
            <a href="#" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '32px', height: '32px', background: 'var(--text-primary)', color: 'var(--bg-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px', fontWeight: 900 }}>SR</div>
              <span className="hide-mobile">WEBWORKS</span>
            </a>
          </div>

          <div className="nav-links hide-mobile" style={{ display: 'flex', gap: '2.5rem', alignItems: 'center' }}>
            {navLinks.map((link) => (
              <a key={link.name} href={link.href} className="nav-link" data-cursor="EXPLORE">
                {link.name}
              </a>
            ))}
          </div>

          <div className="nav-cta hide-mobile">
            <a href="#contact" className="btn-primary" data-cursor="LET'S GO →">
              Let's Work Together &rarr;
            </a>
          </div>

          <button 
            className="mobile-menu-btn show-mobile" 
            onClick={() => setMobileMenuOpen(true)}
            style={{ display: 'none' }}
          >
            <Menu size={24} />
          </button>
        </div>
      </motion.nav>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: '-100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '-100%' }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'var(--bg-secondary)',
              zIndex: 200,
              padding: '2rem 5%',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4rem' }}>
              <div style={{ width: '32px', height: '32px', background: 'var(--text-primary)', color: 'var(--bg-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px', fontWeight: 900 }}>SR</div>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X size={32} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginTop: 'auto', marginBottom: 'auto' }}>
              {navLinks.map((link, i) => (
                <motion.a
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.1 }}
                  style={{ fontSize: '3rem', fontWeight: 700, textTransform: 'uppercase' }}
                >
                  {link.name}
                </motion.a>
              ))}
              <motion.a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + navLinks.length * 0.1 }}
                style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}
              >
                Contact
              </motion.a>
            </div>
            
            <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', fontSize: '40vw', fontWeight: 900, opacity: 0.03, pointerEvents: 'none', lineHeight: 1 }}>
              SR
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
