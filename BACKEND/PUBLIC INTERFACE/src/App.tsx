import React, { useState, useEffect } from 'react';
import { PageLoad } from './components/PageLoad';
import { CustomCursor } from './components/layout/CustomCursor';
import { Navbar } from './components/layout/Navbar';
import { Hero } from './components/sections/Hero';
import { ScrollIntro } from './components/sections/ScrollIntro';
import { Services } from './components/sections/Services';
import { SelectedWork } from './components/sections/SelectedWork';
import { About } from './components/sections/About';
import { Technology } from './components/sections/Technology';
import { Process } from './components/sections/Process';
import { WhyUs } from './components/sections/WhyUs';
import { Contact } from './components/sections/Contact';
import { Footer } from './components/layout/Footer';
import './index.css';
import './styles/components.css';

function App() {
  const [loading, setLoading] = useState(true);

  // Scroll to top on load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <div className="noise-overlay" />
      <CustomCursor />
      
      {loading && <PageLoad onComplete={() => setLoading(false)} />}
      
      <div style={{ opacity: loading ? 0 : 1, transition: 'opacity 0.5s ease', visibility: loading ? 'hidden' : 'visible' }}>
        <Navbar />
        <main>
          <Hero />
          <ScrollIntro />
          <Services />
          <SelectedWork />
          <About />
          <Technology />
          <Process />
          <WhyUs />
          <Contact />
        </main>
        <Footer />
      </div>
    </>
  );
}

export default App;
