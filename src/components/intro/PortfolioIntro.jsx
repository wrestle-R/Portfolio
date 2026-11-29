import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './portfolio-intro.css';

// Refresh sequence from the supplied recording: small name in the middle,
// name rises to the header, then the existing page reveals automatically.
export default function PortfolioIntro({ onReveal, onComplete }) {
  const [phase, setPhase] = useState('name');
  const [landing, setLanding] = useState({ x: 32, y: 43 });
  const callbacks = useRef({ onReveal, onComplete });
  callbacks.current = { onReveal, onComplete };

  useLayoutEffect(() => {
    // The intro now covers the page, so the pre-JavaScript gate can safely open.
    document.documentElement.removeAttribute('data-intro-pending');
    const locateLogo = () => {
      const logo = document.querySelector('.nb-mark');
      if (!logo) return;
      const rect = logo.getBoundingClientRect();
      setLanding({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    };
    locateLogo();
    document.fonts.ready.then(locateLogo);
    window.addEventListener('resize', locateLogo);
    const previousBody = document.body.style.overflow;
    const previousRoot = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('resize', locateLogo);
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousRoot;
    };
  }, []);

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => { callbacks.current.onReveal(); callbacks.current.onComplete(); };
    if (motion.matches) { finish(); return; }
    const rise = setTimeout(() => setPhase('rising'), 1050);
    const reveal = setTimeout(() => {
      setPhase('revealing');
      callbacks.current.onReveal();
    }, 1500);
    const complete = setTimeout(() => callbacks.current.onComplete(), 3100);
    const onKey = event => { if (event.key === 'Escape') finish(); };
    const onMotion = () => { if (motion.matches) finish(); };
    window.addEventListener('keydown', onKey);
    motion.addEventListener('change', onMotion);
    return () => {
      clearTimeout(rise);
      clearTimeout(reveal);
      clearTimeout(complete);
      window.removeEventListener('keydown', onKey);
      motion.removeEventListener('change', onMotion);
    };
  }, []);

  return (
    <div className="portfolio-intro" data-phase={phase} aria-hidden="true">
      <div className="portfolio-intro__backdrop" />
      <span className="portfolio-intro__name" style={{ '--landing-x': `${landing.x}px`, '--landing-y': `${landing.y}px` }}>
        <span className="portfolio-intro__full-name">
          {['russel ', 'daniel ', 'paul'].map((word, wordIndex) => (
            <span className="portfolio-intro__word" key={word}>
              <span className="portfolio-intro__letter" style={{ '--letter-delay': `${[0, 7, 14][wordIndex] * 36}ms` }}>{word[0]}</span>
              <span className="portfolio-intro__tail">{word.slice(1).split('').map((letter, index) => (
                <span className="portfolio-intro__letter" key={index} style={{ '--letter-delay': `${([0, 7, 14][wordIndex] + index + 1) * 36}ms` }}>{letter === ' ' ? '\u00a0' : letter}</span>
              ))}</span>
            </span>
          ))}
        </span>
        <span className="portfolio-intro__mark">r<span>dp</span><span className="nb-cursor">_</span></span>
      </span>
    </div>
  );
}
