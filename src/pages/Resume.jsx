import {useEffect, useRef, useState} from 'react';
import {Download, FileImage, FileText, Moon, Sun} from 'lucide-react';
import {useTheme} from '../context/ThemeContext';
import './remake.css';
import './resume.css';

const resumePdf = '/Resume/Resume.pdf';
const resumeImage = '/Resume/Resume.jpg';

export default function Resume() {
  const {theme, toggleTheme} = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const imageRef = useRef(null);

  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setImageFailed(true);
  }, []);

  return <div className="notebook nb-resume">
    <a href="#resume-main" className="nb-skip">Skip to résumé</a>
    <div className="nb-page">
      <header className="nb-nav">
        <a href="/" className="nb-mark" aria-label="Russel home">r<span>dp</span><span className="nb-cursor">_</span></a>
        <nav aria-label="Résumé navigation"><a href="/">home</a></nav>
        <button aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={event => toggleTheme(event.currentTarget)}>
          {theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}
        </button>
      </header>
      <main id="resume-main">
        <section className="nb-resume-intro" aria-labelledby="resume-title">
          <div className="nb-resume-heading">
            <div><span className="nb-tiny">RDP / RÉSUMÉ</span><h1 id="resume-title">Résumé</h1></div>
            <p>Russel Daniel Paul<span>Full Stack Developer</span></p>
          </div>
          <div className="nb-resume-actions" aria-label="Résumé files">
            <a href={resumePdf} download="Russel_Daniel_Paul_Resume.pdf" data-admin-event="resume_pdf"><Download size={15} aria-hidden="true"/> Download PDF</a>
            <a href={resumeImage} download="Russel_Daniel_Paul_Resume.jpg" data-admin-event="resume_image"><FileImage size={15} aria-hidden="true"/> Download image</a>
            <a href={resumePdf} target="_blank" rel="noopener noreferrer"><FileText size={15} aria-hidden="true"/> Open PDF</a>
          </div>
        </section>
        <section className="nb-resume-preview" aria-labelledby="resume-preview-title">
          <span className="nb-tape" aria-hidden="true"/>
          <div className="nb-resume-toolbar"><FileText size={14} aria-hidden="true"/><h2 id="resume-preview-title">Resume.pdf</h2><span>preview</span></div>
          {imageFailed ? <div className="nb-resume-error" role="status">
            <FileText size={28} aria-hidden="true"/>
            <p>The image preview couldn’t load.</p>
            <a href={resumePdf} target="_blank" rel="noopener noreferrer">Open the PDF instead</a>
          </div> : <a className="nb-resume-paper" href={resumePdf} target="_blank" rel="noopener noreferrer" aria-label="Open Russel Daniel Paul's résumé PDF">
            <img ref={imageRef} src={resumeImage} width="1275" height="1650" alt="Russel Daniel Paul Resume" onError={() => setImageFailed(true)}/>
          </a>}
        </section>
      </main>
      <footer className="nb-footer"><span>running out of excuses ❤️</span><a href="/">back to portfolio</a><span>© {new Date().getFullYear()}</span></footer>
    </div>
  </div>;
}
