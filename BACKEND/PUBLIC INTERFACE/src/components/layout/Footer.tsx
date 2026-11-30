import React from 'react';
import { motion } from 'framer-motion';

export const Footer = () => {
  return (
    <footer style={{ padding: '8rem 0 4rem', backgroundColor: 'var(--bg-color)', borderTop: '1px solid var(--border-color)' }}>
      <div className="container">
        <div className="grid-2" style={{ marginBottom: '6rem' }}>
          <div>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: '1rem' }}>SR WEBWORKS</h2>
            <p style={{ maxWidth: '300px', fontSize: '1.125rem' }}>We build digital experiences that move.</p>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
            <div>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '1.5rem', fontSize: '1rem' }}>Navigation</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <li><a href="#work" className="footer-link">Work</a></li>
                <li><a href="#services" className="footer-link">Services</a></li>
                <li><a href="#about" className="footer-link">About</a></li>
                <li><a href="#process" className="footer-link">Process</a></li>
                <li><a href="#contact" className="footer-link">Contact</a></li>
              </ul>
            </div>
            
            <div>
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '1.5rem', fontSize: '1rem' }}>Contact</h4>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <li><a href="mailto:sathishideal11@gmail.com" className="footer-link">sathishideal11@gmail.com</a></li>
                <li><a href="https://www.linkedin.com/in/sathishideal11" target="_blank" rel="noopener noreferrer" className="footer-link">LinkedIn</a></li>
                <li><a href="https://instagram.com/whotf_jxrx" target="_blank" rel="noopener noreferrer" className="footer-link">Instagram</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem', borderTop: '1px solid var(--border-color)', paddingTop: '2rem' }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            &copy; 2026 SR WEBWORKS. All rights reserved.
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--text-primary)' }}>
            <span className="pulse-dot" style={{ display: 'inline-block', width: '6px', height: '6px', background: '#22c55e', borderRadius: '50%' }}></span>
            Available for selected projects
          </div>
        </div>
      </div>
    </footer>
  );
};
