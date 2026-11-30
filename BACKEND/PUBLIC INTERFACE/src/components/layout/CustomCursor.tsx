import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export const CustomCursor = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [hoverText, setHoverText] = useState('');
  const [isVisible, setIsVisible] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    // Check if it's a touch device
    if (window.matchMedia('(pointer: coarse)').matches) {
      setIsTouchDevice(true);
      return;
    }

    const updateMousePosition = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener('mousemove', updateMousePosition);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    const handleHoverStart = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const clickable = target.closest('a, button, [data-cursor]');
      
      if (clickable) {
        setIsHovering(true);
        const text = clickable.getAttribute('data-cursor');
        if (text) setHoverText(text);
        else setHoverText('');
      } else {
        setIsHovering(false);
        setHoverText('');
      }
    };

    window.addEventListener('mouseover', handleHoverStart);

    return () => {
      window.removeEventListener('mousemove', updateMousePosition);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      window.removeEventListener('mouseover', handleHoverStart);
    };
  }, [isVisible]);

  if (isTouchDevice || !isVisible) return null;

  return (
    <motion.div
      className="custom-cursor"
      animate={{
        x: mousePosition.x - (isHovering && hoverText ? 40 : 10),
        y: mousePosition.y - (isHovering && hoverText ? 40 : 10),
        scale: isHovering ? (hoverText ? 1 : 1.5) : 1,
        backgroundColor: isHovering && hoverText ? 'var(--accent-primary)' : 'rgba(255,255,255,1)',
        width: isHovering && hoverText ? 80 : 20,
        height: isHovering && hoverText ? 80 : 20,
      }}
      transition={{ type: 'tween', ease: 'backOut', duration: 0.15 }}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        borderRadius: '50%',
        pointerEvents: 'none',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        mixBlendMode: isHovering && !hoverText ? 'difference' : 'normal',
      }}
    >
      {isHovering && hoverText && (
        <span style={{ color: '#000', fontSize: '10px', fontWeight: 700, letterSpacing: '1px' }}>
          {hoverText}
        </span>
      )}
    </motion.div>
  );
};
