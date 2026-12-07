import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, ExternalLink, Search, X, Send, CheckCircle2, Star } from 'lucide-react';

import { PUBLIC_API_BASE, PUBLIC_SERVER_ORIGIN } from '../../config/api';

const API_BASE = PUBLIC_API_BASE;

const resolvePublicImage = (src?: string) => {
  if (!src) return 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop';
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) return src;
  return `${PUBLIC_SERVER_ORIGIN}${src.startsWith('/') ? src : `/${src}`}`;
};

interface PublicProject {
  id: string;
  portfolioCode?: string;
  slug?: string;
  title: string;
  category: string;
  industry?: string;
  clientName?: string;
  thumbnail?: string;
  coverImage?: string;
  gallery?: string[];
  shortDescription?: string;
  description: string;
  challenges?: string;
  solutionsProvided?: string;
  keyFeatures?: string[];
  deliverables?: string[];
  outcomes?: string;
  technologies: string[];
  liveUrl?: string;
  demoUrl?: string;
  featured?: boolean;
  caseStudy?: string;
}

const FALLBACK_PROJECTS: PublicProject[] = [
  {
    id: 'featured-ai-bms',
    title: 'SR WEBWORKS ENTERPRISE BMS',
    category: 'CRM & ERP Solutions',
    description: 'AI-powered business management, client onboarding, invoicing, and analytics orchestration platform.',
    shortDescription: 'AI-powered business management and revenue operations suite.',
    technologies: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop',
    featured: true,
  },
  {
    id: 'featured-insightiq',
    title: 'INSIGHTIQ ANALYTICS',
    category: 'AI & Machine Learning',
    description: 'Real-time business intelligence and automated executive reporting cockpit.',
    shortDescription: 'Real-time AI business intelligence dashboard.',
    technologies: ['React', 'Python', 'Data Viz'],
    coverImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1200&auto=format&fit=crop',
    featured: true,
  },
  {
    id: 'featured-smartcity',
    title: 'SMART CITY CIVIC PORTAL',
    category: 'Web Applications',
    description: 'Citizen service routing, live telemetry, and municipal SLA tracking platform.',
    shortDescription: 'Civic issue management & live SLA orchestration.',
    technologies: ['Next.js', 'PostgreSQL', 'Maps'],
    coverImage: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?q=80&w=1200&auto=format&fit=crop',
    featured: false,
  },
];

export const SelectedWork = () => {
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [loadedFromApi, setLoadedFromApi] = useState(false);
  const [selectedCat, setSelectedCat] = useState('All');
  const [selectedTech, setSelectedTech] = useState('All');
  const [search, setSearch] = useState('');
  const [activeDetail, setActiveDetail] = useState<{
    project: PublicProject;
    caseStudies: any[];
    relatedProjects: PublicProject[];
    relatedServices: any[];
  } | null>(null);

  // Public Enquiry state inside detail modal
  const [enqName, setEnqName] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqMsg, setEnqMsg] = useState('');
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqDone, setEnqDone] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/modules/public/portfolio`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data?.projects) && json.data.projects.length > 0) {
          setProjects(json.data.projects);
          setLoadedFromApi(true);
        } else {
          setProjects(FALLBACK_PROJECTS);
        }
      })
      .catch(() => {
        setProjects(FALLBACK_PROJECTS);
      });
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))],
    [projects]
  );

  const technologies = useMemo(
    () => ['All', ...Array.from(new Set(projects.flatMap((p) => p.technologies || []))).slice(0, 12)],
    [projects]
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (selectedCat !== 'All' && p.category !== selectedCat) return false;
      if (selectedTech !== 'All' && !(p.technologies || []).includes(selectedTech)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!`${p.title} ${p.category} ${p.shortDescription || p.description} ${(p.technologies || []).join(' ')}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [projects, selectedCat, selectedTech, search]);

  const openProjectModal = async (project: PublicProject) => {
    setEnqDone(false);
    setEnqMsg('');
    if (!loadedFromApi) {
      setActiveDetail({ project, caseStudies: [], relatedProjects: [], relatedServices: [] });
      return;
    }

    fetch(`${API_BASE}/modules/public/portfolio/${project.id}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: 'view' }),
    }).catch(() => {});

    try {
      const res = await fetch(`${API_BASE}/modules/public/portfolio/${project.slug || project.id}`);
      const json = await res.json();
      if (json?.success && json.data?.project) {
        setActiveDetail(json.data);
        return;
      }
    } catch {
      // fall back to summary object
    }
    setActiveDetail({ project, caseStudies: [], relatedProjects: [], relatedServices: [] });
  };

  const handleTrackDemo = (id: string) => {
    if (!loadedFromApi) return;
    fetch(`${API_BASE}/modules/public/portfolio/${id}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: 'demo_click' }),
    }).catch(() => {});
  };

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDetail || !enqName.trim() || !enqEmail.trim()) return;
    setEnqSubmitting(true);
    try {
      const targetUrl = loadedFromApi
        ? `${API_BASE}/modules/public/portfolio/${activeDetail.project.id}/enquiry`
        : `${API_BASE}/crm/public/leads`;
      await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: enqName.trim(),
          email: enqEmail.trim(),
          phone: enqPhone.trim(),
          projectType: activeDetail.project.category,
          message: `[Portfolio Enquiry: ${activeDetail.project.title}] ${enqMsg.trim()}`,
        }),
      });
      setEnqDone(true);
      setEnqName('');
      setEnqEmail('');
      setEnqPhone('');
      setEnqMsg('');
    } finally {
      setEnqSubmitting(false);
    }
  };

  return (
    <section id="work" style={{ padding: '10vh 0', backgroundColor: 'var(--bg-secondary)' }}>
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ marginBottom: '2.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1.5rem' }}
        >
          <div>
            <div className="eyebrow" style={{ marginBottom: '1rem' }}>
              {loadedFromApi ? 'Live Company Portfolio' : 'Portfolio'}
            </div>
            <h2>SELECTED WORK</h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search portfolio..."
                style={{
                  padding: '0.55rem 0.9rem 0.55rem 2.1rem',
                  borderRadius: '100px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                }}
              />
            </div>
            <select
              value={selectedTech}
              onChange={(e) => setSelectedTech(e.target.value)}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: '100px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
              }}
            >
              {technologies.map((t) => (
                <option key={t} value={t}>{t === 'All' ? 'All Technologies' : t}</option>
              ))}
            </select>
          </div>
        </motion.div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '3rem' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '100px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: selectedCat === cat ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                background: selectedCat === cat ? 'var(--accent-primary)' : 'transparent',
                color: selectedCat === cat ? '#06150E' : 'var(--text-secondary)',
                transition: 'all 0.25s ease',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '5rem' }}>
          {filtered.map((project, idx) => (
            <motion.div
              key={project.id || idx}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-10%' }}
              transition={{ duration: 0.6 }}
              onClick={() => openProjectModal(project)}
              className="project-panel group"
              style={{ position: 'relative', cursor: 'pointer' }}
              data-cursor="VIEW"
            >
              <div style={{ overflow: 'hidden', borderRadius: '14px', marginBottom: '1.5rem', position: 'relative', border: '1px solid var(--border-color)' }}>
                <motion.img
                  src={resolvePublicImage(project.coverImage || project.thumbnail)}
                  alt={project.title}
                  style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '16/9', maxHeight: '520px', objectFit: 'cover' }}
                  whileHover={{ scale: 1.03 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                />
                {project.featured && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '16px',
                      left: '16px',
                      padding: '6px 14px',
                      borderRadius: '100px',
                      background: 'rgba(10, 20, 15, 0.85)',
                      color: '#34d399',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      border: '1px solid rgba(52,211,153,0.35)',
                    }}
                  >
                    <Star size={12} /> Featured Showcase
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.5rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '260px' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.35rem' }}>
                    {project.category}{project.clientName ? ` • ${project.clientName}` : ''}
                  </div>
                  <h3 style={{ marginBottom: '0.5rem' }}>{project.title}</h3>
                  <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)', maxWidth: '720px' }}>
                    {project.shortDescription || project.description}
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {(project.technologies || []).map((tag) => (
                      <span key={tag} style={{ padding: '4px 12px', border: '1px solid var(--border-color)', borderRadius: '100px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {(project.demoUrl || project.liveUrl) && (
                    <a
                      href={project.demoUrl || project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTrackDemo(project.id);
                      }}
                      style={{
                        padding: '0.65rem 1.15rem',
                        borderRadius: '100px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      Live Demo <ExternalLink size={14} />
                    </a>
                  )}
                  <div style={{ padding: '1rem', background: 'var(--border-color)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="project-arrow">
                    <ArrowUpRight size={24} color="var(--accent-primary)" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Project & Case Study Detail Modal */}
      <AnimatePresence>
        {activeDetail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveDetail(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(0, 0, 0, 0.84)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
            }}
          >
            <motion.div
              initial={{ scale: 0.96, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '920px',
                maxHeight: '90vh',
                overflowY: 'auto',
                borderRadius: '18px',
                background: '#111613',
                border: '1px solid rgba(255,255,255,0.12)',
                padding: '2rem',
                color: '#F3F5F2',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: '#34d399', fontWeight: 700, textTransform: 'uppercase' }}>
                    {activeDetail.project.category}{activeDetail.project.clientName ? ` • ${activeDetail.project.clientName}` : ''}
                  </div>
                  <h2 style={{ fontSize: '1.75rem', margin: '0.25rem 0 0' }}>{activeDetail.project.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDetail(null)}
                  style={{ background: 'transparent', border: 'none', color: '#9CA8A0', cursor: 'pointer', padding: '4px' }}
                >
                  <X size={22} />
                </button>
              </div>

              <img
                src={resolvePublicImage(activeDetail.project.coverImage || activeDetail.project.thumbnail)}
                alt={activeDetail.project.title}
                style={{ width: '100%', maxHeight: '340px', objectFit: 'cover', borderRadius: '12px', marginBottom: '1.5rem' }}
              />

              <p style={{ lineHeight: 1.7, color: '#D1D9D3', marginBottom: '1.25rem' }}>
                {activeDetail.project.description}
              </p>

              {(activeDetail.project.challenges || activeDetail.project.solutionsProvided) && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h4 style={{ margin: '0 0 0.5rem', color: '#34d399', fontSize: '0.9rem' }}>Challenges</h4>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: '#B8C2BC' }}>{activeDetail.project.challenges || '—'}</p>
                  </div>
                  <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h4 style={{ margin: '0 0 0.5rem', color: '#34d399', fontSize: '0.9rem' }}>Solution Delivered</h4>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: '#B8C2BC' }}>{activeDetail.project.solutionsProvided || '—'}</p>
                  </div>
                </div>
              )}

              {activeDetail.project.outcomes && (
                <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(38,155,118,0.12)', border: '1px solid rgba(38,155,118,0.3)', marginBottom: '1.5rem' }}>
                  <h4 style={{ margin: '0 0 0.35rem', color: '#6ee7b7', fontSize: '0.9rem' }}>Verified Results</h4>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>{activeDetail.project.outcomes}</p>
                </div>
              )}

              {activeDetail.caseStudies?.length > 0 && (
                <div style={{ marginBottom: '1.5rem', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <h4 style={{ margin: '0 0 0.5rem', color: '#34d399' }}>Case Study: {activeDetail.caseStudies[0].title}</h4>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#B8C2BC' }}>{activeDetail.caseStudies[0].proposedSolution || activeDetail.caseStudies[0].projectOverview}</p>
                </div>
              )}

              {/* Direct Portfolio Project Enquiry Form */}
              <div style={{ padding: '1.25rem', borderRadius: '14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <h4 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>Interested in a similar solution? Request a Consultation</h4>
                {enqDone ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399', fontSize: '0.9rem' }}>
                    <CheckCircle2 size={18} /> Enquiry received! Our SR WEBWORKS team will contact you shortly.
                  </div>
                ) : (
                  <form onSubmit={handleSubmitEnquiry} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                    <input required value={enqName} onChange={(e) => setEnqName(e.target.value)} placeholder="Enter your name *" style={{ padding: '0.6rem 0.85rem', borderRadius: '8px', background: '#0B0F0D', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '0.85rem' }} />
                    <input required type="email" value={enqEmail} onChange={(e) => setEnqEmail(e.target.value)} placeholder="Enter your email address *" style={{ padding: '0.6rem 0.85rem', borderRadius: '8px', background: '#0B0F0D', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '0.85rem' }} />
                    <input value={enqPhone} onChange={(e) => setEnqPhone(e.target.value)} placeholder="Enter your phone number (optional)" style={{ padding: '0.6rem 0.85rem', borderRadius: '8px', background: '#0B0F0D', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '0.85rem' }} />
                    <input value={enqMsg} onChange={(e) => setEnqMsg(e.target.value)} placeholder="Enter your project details" style={{ gridColumn: '1 / -1', padding: '0.6rem 0.85rem', borderRadius: '8px', background: '#0B0F0D', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: '0.85rem' }} />
                    <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                      {activeDetail.project.liveUrl && (
                        <a href={activeDetail.project.liveUrl} target="_blank" rel="noreferrer" onClick={() => handleTrackDemo(activeDetail.project.id)} style={{ color: '#34d399', fontSize: '0.85rem', fontWeight: 600 }}>
                          Visit Live Project &rarr;
                        </a>
                      )}
                      <button
                        type="submit"
                        disabled={enqSubmitting}
                        style={{
                          marginLeft: 'auto',
                          padding: '0.65rem 1.25rem',
                          borderRadius: '100px',
                          background: '#269B76',
                          color: '#04120B',
                          border: 'none',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Send size={14} /> {enqSubmitting ? 'Sending...' : 'Send Project Enquiry'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
