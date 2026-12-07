import React, { useState } from 'react';
import { PUBLIC_API_BASE } from '../../config/api';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';

export const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    type: '',
    budget: '',
    message: '',
    document: null as File | null
  });
  
  const [submitted, setSubmitted] = useState(false);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, document: e.target.files[0] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    
    try {
      const data = new FormData();
      data.append('name', formData.name.trim());
      data.append('email', formData.email.trim());
      data.append('phone', formData.phone.trim());
      data.append('type', formData.type);
      data.append('budget', formData.budget);
      data.append('message', formData.message.trim());
      data.append('source', 'Website');
      if (formData.document) {
        data.append('document', formData.document);
      }

      const response = await fetch(`${PUBLIC_API_BASE}/crm/public/leads`, {
        method: 'POST',
        body: data,
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.message || 'Failed to submit form');
      }
      alert('Message sent successfully!');

      setTimeout(() => {
        setFormData({ name: '', email: '', phone: '', type: '', budget: '', message: '', document: null });
        setSubmitted(false);
      }, 3000);
    } catch (error: any) {
      console.error('Error submitting lead:', error);
      setSubmitted(false);
      alert(error?.message ? `Failed to send project brief: ${error.message}` : 'Failed to send project brief. Please try again later.');
    }
  };

  return (
    <section id="contact" style={{ padding: '15vh 0', backgroundColor: 'var(--bg-secondary)', position: 'relative', overflow: 'hidden' }}>
      
      {/* Background Animated Gradient */}
      <motion.div 
        animate={{ 
          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] 
        }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'radial-gradient(circle at center, rgba(212,139,85,0.05) 0%, transparent 50%)',
          backgroundSize: '200% 200%',
          zIndex: 0
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 10 }}>
        <div className="grid-2">
          
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h1 style={{ fontSize: 'clamp(3rem, 6vw, 5rem)', marginBottom: '1rem', lineHeight: 1 }}>HAVE AN<br/>IDEA?</h1>
            <h1 style={{ fontSize: 'clamp(3rem, 6vw, 5rem)', color: 'var(--accent-primary)', marginBottom: '2rem', lineHeight: 1 }}>LET'S BUILD IT.</h1>
            <p style={{ maxWidth: '400px', fontSize: '1.25rem' }}>
              Tell us what you're building. We'll help turn the idea into a digital experience people remember.
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            style={{ background: 'var(--bg-color)', padding: '3rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.5rem' }}>LET'S CREATE SOMETHING GREAT.</h3>
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="grid-2" style={{ gap: '1.5rem' }}>
                <input type="text" name="name" placeholder="Enter your name" value={formData.name} onChange={handleChange} className="form-input" required />
                <input type="email" name="email" placeholder="Enter your email" value={formData.email} onChange={handleChange} className="form-input" required />
              </div>
              
              <input type="tel" name="phone" placeholder="Enter your phone number" value={formData.phone} onChange={handleChange} className="form-input" required />
              
              <select name="type" value={formData.type} onChange={handleChange} className="form-input" required>
                <option value="" disabled>Select project type</option>
                <option value="static">Static Websites</option>
                <option value="dynamic">Dynamic Websites</option>
                <option value="ecommerce">E-Commerce Websites</option>
                <option value="social">Social Media Websites</option>
                <option value="booking">Booking & Reservation Websites</option>
                <option value="educational">Educational / E-Learning Websites</option>
                <option value="financial">Financial Websites</option>
                <option value="healthcare">Healthcare Websites</option>
                <option value="government">Government / Public-Service Websites</option>
                <option value="saas">SaaS Websites</option>
                <option value="ai">AI-Powered Websites</option>
                <option value="realtime">Real-Time Web Applications</option>
                <option value="marketplace">Marketplace Websites</option>
                <option value="management">Management System Websites</option>
                <option value="content">Content-Based Websites</option>
              </select>

              <div className="grid-2" style={{ gap: '1.5rem' }}>
                <select name="budget" value={formData.budget} onChange={handleChange} className="form-input" required>
                  <option value="" disabled>Select your budget</option>
                  <option value="Under ₹10,000">Under ₹10,000</option>
                  <option value="₹10,000 – ₹25,000">₹10,000 – ₹25,000</option>
                  <option value="₹25,000 – ₹50,000">₹25,000 – ₹50,000</option>
                  <option value="₹50,000 – ₹1,00,000">₹50,000 – ₹1,00,000</option>
                  <option value="₹1,00,000 – ₹2,50,000">₹1,00,000 – ₹2,50,000</option>
                  <option value="₹2,50,000 – ₹5,00,000">₹2,50,000 – ₹5,00,000</option>
                  <option value="Above ₹5,00,000">Above ₹5,00,000</option>
                  <option value="Let's discuss">Let's discuss</option>
                </select>
                
                <div style={{ position: 'relative' }}>
                  <input 
                    type="file" 
                    id="document" 
                    name="document" 
                    onChange={handleFileChange} 
                    accept=".pdf,application/pdf,.doc,application/msword,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', border: 0 }}
                  />
                  <label 
                    htmlFor="document" 
                    className="form-input" 
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', borderStyle: formData.document ? 'solid' : 'dashed', borderColor: formData.document ? 'var(--accent-primary)' : 'var(--border-color)' }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {formData.document ? formData.document.name : '📎 Upload PDF / DOC / DOCX'}
                    </span>
                    {formData.document && (
                      <button 
                        type="button" 
                        onClick={(e) => {
                          e.preventDefault();
                          setFormData({ ...formData, document: null });
                        }}
                        style={{ marginLeft: '1rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </label>
                </div>
              </div>

              <textarea name="message" placeholder="Enter your project details, timeline, and budget" value={formData.message} onChange={handleChange} className="form-input" rows={5} required></textarea>
              
              <button 
                type="submit" 
                className="btn-primary"
                style={{ width: '100%', marginTop: '1rem', background: submitted ? '#22c55e' : 'var(--text-primary)', color: submitted ? '#fff' : 'var(--bg-color)' }}
                disabled={submitted}
              >
                {submitted ? '✓ PROJECT RECEIVED' : 'Send Project Brief \u2192'}
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
