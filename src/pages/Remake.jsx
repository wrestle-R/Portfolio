import {useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore} from 'react';
import {BookOpen, Code2, Github, Instagram, Moon, Smartphone, Layers, Sun, Trophy} from 'lucide-react';
import {useTheme} from '../context/ThemeContext';
import {useNavigate} from 'react-router-dom';
import {scrollToSection} from '../lib/section-scroll';
import {getGitHubContributions} from '../lib/github-api';
import {MINECRAFT_URL} from '../lib/site-urls';
import Contact from '../components/Contact';
import LatestWriting from '../components/LatestWriting';
import ContributionCalendar from '../components/ContributionCalendar';
import PortfolioIntro from '../components/intro/PortfolioIntro';
import KoiPond from '../components/pond/KoiPond';
import PortfolioImageViewer from '../components/PortfolioImageViewer';
import './remake.css';
// A full document load starts a new intro; client route remounts do not.
let documentIntroPending = typeof window !== 'undefined' && window.location.pathname === '/';
const mobileProjectsQuery='(max-width: 620px)';
const subscribeProjects=callback=>{const query=window.matchMedia(mobileProjectsQuery);query.addEventListener('change',callback);return()=>query.removeEventListener('change',callback)};
const mobileProjectsSnapshot=()=>window.matchMedia(mobileProjectsQuery).matches;
const desktopProjectsSnapshot=()=>false;
const projects=[
 {name:'Multi Codex',kind:'DESKTOP TOOL',description:'I use this to keep my Codex logins and VS Code windows separate.',tech:['React','TypeScript','Rust','Tauri'],image:'multi-codex',repo:'multi-codex',url:'https://github.com/wrestle-R/multi-codex/releases/latest'},
 {name:'Vathavaran Variables',kind:'WEB APP + CLI',description:'Sync environment files with their GitHub repositories. One less thing to move around by hand.',tech:['React','Node.js','Firebase'],image:'Varte',repo:'Vathavaran-Variables',url:'https://vathavaran-variable.vercel.app/'},
 {name:'T3code Themes',kind:'ANIMATED THEMES',description:'Animated themes for T3 Code. It started with fish swimming around my chat.',tech:['Next.js','TypeScript','CSS'],preview:{light:'/Projects/T3code-Themes_landing_light.png',dark:'/Projects/T3code-Themes_landing_dark.png'},repo:'T3code-Themes',url:'https://t3code-themes.vercel.app/'},
 {name:'HyprTrack',kind:'LINUX / DESKTOP',description:'I track my app usage on Hyprland. Everything stays on my machine.',tech:['Rust','Tauri','Python','SQLite'],image:'HyprTrack',repo:'HyprTrack',url:'https://github.com/wrestle-R/HyprTrack/releases/latest'},
 {name:'Bible Wordle',kind:'A LITTLE WORD GAME',description:'Wordle with words from the Bible. Six guesses, one word, a fresh puzzle.',tech:['React','JavaScript','CSS'],image:'Bible_Wordle',repo:'Bible-Wordle',url:'https://biblical-wordle.vercel.app/'},
 {name:'ASOIAF',kind:'EXPLORING WESTEROS',description:'Characters and storylines across Westeros and Essos.',tech:['React','JavaScript','Tailwind'],image:'ASOIAF',repo:'ASOIAF',url:'https://asoiaf-rdp.vercel.app/'},
 {name:'LogIt',platform:'android',kind:'ANDROID APP + WIDGETS',description:'Track activities, build habits, and log progress from Android widgets.',tech:['Kotlin','Android','Firebase'],preview:{light:'/Projects/LogIt_preview_light.png',dark:'/Projects/LogIt_preview_dark.png'},repo:'LogIt',url:'https://github.com/wrestle-R/LogIt/releases/latest'},
 {name:'Expenser',kind:'PERSONAL FINANCE',description:'Income, expenses, and recurring transactions across bank, cash, and Splitwise.',tech:['Next.js','React Native','TypeScript'],preview:{light:'/Projects/Expenser_preview_light.png',dark:'/Projects/Expenser_preview_dark.png'},repo:'Expenser',url:'https://expenser-rdp.vercel.app/'}];
function Activity(){
 const [result,setResult]=useState(null);
 useEffect(()=>{const controller=new AbortController();getGitHubContributions('wrestle-R',{signal:controller.signal}).then(setResult).catch(()=>{if(!controller.signal.aborted)setResult({kind:'error'})});return()=>controller.abort()},[]);
 const days=result?.contributions;
 return <section className="nb-activity" aria-label="GitHub activity"><div className="nb-section-top"><h2>Life in commits</h2><a href="https://github.com/wrestle-R">@wrestle-R</a></div>{days?<><ContributionCalendar days={days.slice(-364)}/><div className="nb-calendar-foot"><span>{days.reduce((n,d)=>n+d.count,0).toLocaleString()} contributions in the loaded period</span><span>Less <i data-level="0"/><i data-level="2"/><i data-level="4"/> More</span></div></>:<p className="nb-muted" role="status">{result?'The contribution calendar is unavailable. You can still visit my GitHub.':'Loading the real contribution calendar…'}</p>}</section>
}
export default function Remake(){
 const {theme,toggleTheme}=useTheme();
 const navigate=useNavigate();
 const cancelScroll=useRef(null);
 useEffect(()=>()=>cancelScroll.current?.(),[]);
 function navigateSection(event){
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const hash=event.currentTarget.getAttribute('href');
  const target=hash==='#'?document.documentElement:document.getElementById(hash.slice(1));
  if(!target)return;
  event.preventDefault();
  cancelScroll.current?.();
  navigate(hash,{preventScrollReset:true});
  cancelScroll.current=scrollToSection(target);
 }
 const initialIntro=useRef(documentIntroPending);
 const [intro,setIntro]=useState(false);
 const [refresh,setRefresh]=useState('done');
 const [projectPage,setProjectPage]=useState(0);
 const [shuffle,setShuffle]=useState({phase:'idle',direction:1});
 const [expandedImage,setExpandedImage]=useState(null);
 const shuffleTimers=useRef([]);
 const shuffleBusy=useRef(false);
 useEffect(()=>()=>shuffleTimers.current.forEach(clearTimeout),[]);
 const mobileProjects=useSyncExternalStore(subscribeProjects,mobileProjectsSnapshot,desktopProjectsSnapshot);
 const pageSize=mobileProjects?3:4;
 const projectPageCount=Math.ceil(projects.length/pageSize);
 const activeProjectPage=Math.min(projectPage,projectPageCount-1);
 const visibleProjects=projects.slice(activeProjectPage*pageSize,(activeProjectPage+1)*pageSize);
 function changeProjectPage(event){
  if(shuffleBusy.current)return;
  const trigger=event.currentTarget;
  const top=trigger.getBoundingClientRect().top;
  const direction=activeProjectPage===projectPageCount-1?-1:1;
  if(mobileProjects){cancelScroll.current?.();cancelScroll.current=scrollToSection(document.getElementById('projects'))}
  const switchPage=()=>{
   setProjectPage((activeProjectPage+1)%projectPageCount);
   requestAnimationFrame(()=>{if(!mobileProjects&&trigger.isConnected)window.scrollBy({top:trigger.getBoundingClientRect().top-top,behavior:'instant'})});
  };
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){switchPage();return}
  shuffleBusy.current=true;
  setShuffle({phase:'out',direction});
  shuffleTimers.current=[setTimeout(()=>{
   switchPage();setShuffle({phase:'in',direction});
   shuffleTimers.current.push(setTimeout(()=>{setShuffle({phase:'idle',direction});shuffleBusy.current=false},720));
  },200)];
 }
 function expandImage(event,image){
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();setExpandedImage(image);
 }
 useLayoutEffect(()=>{
  if(!initialIntro.current)return;
  documentIntroPending=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let started=false;
  const start=()=>{
   if(started||(!motion.matches&&document.hidden))return;
   started=true;
   if(motion.matches)document.documentElement.removeAttribute('data-intro-pending');
   else {setRefresh('loading');setIntro(true)}
  };
  document.addEventListener('visibilitychange',start);
  motion.addEventListener('change',start);
  start();
  return()=>{document.removeEventListener('visibilitychange',start);motion.removeEventListener('change',start)};
 },[]);
 return <div className="notebook" data-refresh={refresh}><a href="#notebook-main" className="nb-skip">Skip to content</a>
 <KoiPond/>
 {expandedImage&&<PortfolioImageViewer image={expandedImage} onClose={()=>setExpandedImage(null)}/>}
 {intro&&<PortfolioIntro onReveal={()=>setRefresh('revealing')} onComplete={()=>{setIntro(false);setRefresh('done')}}/>}
 <div className="nb-refresh-content" inert={intro?true:undefined}>
 <div className="nb-rail nb-rail-left" aria-label="Personal corners"><a href="https://blogs.russel.is-a.dev/" className="nb-object"><img src="/charms/blog-notebook.webp" alt=""/><span>my writing</span></a></div>
 <div className="nb-rail nb-rail-right" aria-label="Minecraft corner"><a href={MINECRAFT_URL} className="nb-object"><img src="/charms/minecraft-wrestle.webp" alt=""/><span>my little world</span></a></div>
 <div className="nb-page"><header className="nb-nav"><a onClick={navigateSection} href="#" className="nb-mark" aria-label="Russel home">r<span>dp</span><span className="nb-cursor">_</span></a><nav aria-label="Main navigation"><a onClick={navigateSection} href="#projects">projects</a><a onClick={navigateSection} href="#experience">work</a><a onClick={navigateSection} href="#writings">writing</a><a onClick={navigateSection} href="#contact">say hello</a></nav><button aria-label={`Switch to ${theme==='dark'?'light':'dark'} theme`} onClick={e=>toggleTheme(e.currentTarget)}>{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}</button></header>
 <main id="notebook-main"><section className="nb-hero" id="about"><div className="nb-banner" aria-hidden="true"><span className="nb-banner-coord">RDP / PERSONAL SPACE</span><svg viewBox="0 0 760 190" fill="none"><defs><pattern id="hatch" width="6" height="6" patternTransform="rotate(30)" patternUnits="userSpaceOnUse"><path d="M0 0V6" stroke="currentColor" strokeWidth=".5"/></pattern></defs><path d="M130 110 335 15 540 110 335 205Z" stroke="currentColor" strokeDasharray="3 4"/><path d="m280 75-65 34 65 34m200-68 65 34-65 34m-60-67-50 100" stroke="currentColor" strokeWidth="12"/><path d="m280 63-65 34v12l65-34zm200 0 65 34v12l-65-34zm-60-19-50 100v12l50-100z" stroke="currentColor" fill="url(#hatch)"/><path d="M0 165h760M95 0v190m570-190v190" stroke="currentColor" strokeWidth=".4"/><circle cx="380" cy="106" r="85" stroke="currentColor" strokeWidth=".5" strokeDasharray="2 6"/></svg><span className="nb-banner-note">always a work in progress</span></div>
 <div className="nb-profile"><div className="nb-avatar"><img src="/new_dp.jpg" width="100" height="100" alt="Russel Daniel Paul"/></div></div>
 <div className="nb-hero-copy"><span className="nb-greeting">Hey, I'm</span><h1>Russel Daniel Paul<span className="nb-asterisk">✳</span></h1><p className="nb-role">Full Stack Developer <span> / </span> Computer engineer</p><p className="nb-bio">I build web apps, desktop tools, and little things that make everyday life easier.<br/>Outside of coding, I enjoy running, writing, and occasionally write about running.</p><div className="nb-socials"><a href="https://github.com/wrestle-R"><Github size={17}/> GitHub</a><a href="https://www.instagram.com/russeldp10/" aria-label="Instagram russeldp10"><Instagram size={17}/> Instagram</a><a href="/resume"><BookOpen size={16}/> Résumé</a><span>I use Arch, btw.</span></div></div>
 <div className="nb-stack"><h2><Code2 size={19}/> The usual tools</h2><div>{[['React','React.png'],['Next.js','nextdotjs.svg'],['TypeScript',null],['Node.js','nodedotjs.svg'],['Tauri','tauri.svg'],['Python','python.png'],['Git','Git.png'],['Codex','Codex.png']].map(([name,img])=><span key={name}>{img?<img src={`/Techstack/${img}`} alt=""/>:<b data-tech={name}>TS</b>}{name}</span>)}<a className="nb-tool-link" href="https://github.com/wrestle-R/Mbappe-Special" aria-label="Agent skills repository"><Layers size={16} strokeWidth={1.8} aria-hidden="true"/> Skills</a></div></div></section>
 <section className="nb-project-section" id="projects"><div className="nb-section-top"><h2>Things I've built & kept using</h2><span className="nb-tiny">PAGE {activeProjectPage+1} OF {projectPageCount} · 8 PROJECTS</span></div><div className="nb-project-grid" id="nb-project-grid" data-shuffle={shuffle.phase} aria-busy={shuffle.phase!=='idle'} style={{'--shuffle-direction':shuffle.direction}}>{visibleProjects.map((p,i)=><article className="nb-project" key={p.name} style={{'--card-index':i,'--deal-x':`${i%2===0?55:-55}px`,'--deal-angle':`${[3,-3,-2,2][i]}deg`}}><div className="nb-tape"/><div className="nb-preview"><div className="nb-browserbar">{p.platform==='android'?<Smartphone size={11}/>:<><i/><i/><i/></>}<span>{p.platform==='android'?'Android app & widgets':p.repo.toLowerCase()}</span></div><button type="button" className="nb-image-open" aria-label={`Expand ${p.name} preview`} onClick={event=>expandImage(event,{src:p.preview?.[theme] || `/Projects/${p.image}_preview_${theme==='dark'?'dark':'light'}.png`,alt:`${p.name} application preview`,title:p.name})}><img width="1332" height="768" loading="lazy" src={p.preview?.[theme] || `/Projects/${p.image}_preview_${theme==='dark'?'dark':'light'}.png`} alt={p.platform==='android'?'LogIt heatmap widgets with sample activity history':`${p.name} application preview`}/></button></div><div className="nb-project-copy"><span className="nb-tiny">№ {String(projects.indexOf(p)+1).padStart(3,'0')} · {p.kind}</span><h3><a className="nb-project-main" href={p.url}>{p.name}</a></h3><p>{p.description}</p><div className="nb-tags">{p.tech.map(t=><span key={t}>{t}</span>)}</div><div className="nb-project-links"><a className="nb-project-source" href={`https://github.com/wrestle-R/${p.repo}`}><Github size={13}/> Source</a></div></div></article>)}</div><div className="nb-project-pagination"><button className="nb-shuffle" onClick={changeProjectPage} aria-controls="nb-project-grid" disabled={shuffle.phase!=='idle'}>{activeProjectPage<projectPageCount-1?'Next projects':mobileProjects?'Back to first projects':'Previous projects'}</button><span className="nb-tiny">{activeProjectPage+1} / {projectPageCount}</span></div><span className="sr-only" role="status" aria-live="polite">Showing {visibleProjects.map(p=>p.name).join(', ')}</span></section>
 <Activity/>
 <section className="nb-experience" id="experience"><div className="nb-rail nb-rail-arch" aria-label="My Arch setup"><a href="https://blogs.russel.is-a.dev/blog/linux-experience" className="nb-object" aria-label="My Arch Linux setup"><img src="/charms/arch-linux-mark.svg" alt=""/><span>my Arch setup</span></a></div><div className="nb-section-top"><h2>A little work experience</h2><span className="nb-tiny">INTERNSHIPS / 2025—26</span></div>{[['Technode','Sep – Oct 2026','Full Stack Engineer, IoT Solutions','Built and deployed an MQTT dashboard with Next.js and Docker on a VPS.'],['NetstellarIOT Solutions','Jun – Aug 2026','Full Stack Developer, IoT Platforms','Added device-data queues and raised ingestion from 1,600 to 10,000 requests per minute.'],['Technode','Sep 2025 – May 2026','Full Stack Engineer, IoT Solutions','Rebuilt the website and maintained a React and Java dashboard for IoT devices.']].map((e,i)=><article key={e[1]} className="nb-job"><span className="nb-job-number">0{i+1}</span><div><div className="nb-job-title"><h3>{e[0]}</h3><span>{e[1]}</span></div><span className="nb-muted">{e[2]}</span><p>{e[3]}</p></div></article>)}</section>
 <section className="nb-wins" id="wins"><div className="nb-section-top"><h2>Hackathons</h2><Trophy size={18}/></div><p className="nb-muted">More than 15 hackathons. 3 wins. A lot of very little sleep.</p><div className="nb-win-grid">{[['Coherence','ScreenSmart','Runner-up','Coherence.jpg'],['Certifiyo','Trippeer','Second runner-up','Certifiyo.jpg'],['Neural Nexus 2.0','Trekking platform','Second runner-up','Karjat.jpeg']].map(w=><a href={`/Projects/${w[3]}`} key={w[0]} target="_blank" rel="noreferrer" onClick={event=>expandImage(event,{src:`/Projects/${w[3]}`,alt:`${w[0]} certificate`,title:`${w[0]} · ${w[2]}`})} aria-label={`Expand ${w[0]} certificate`}><img loading="lazy" width="320" height="220" src={`/Projects/${w[3]}`} alt={`${w[0]} certificate`}/><span className="nb-tiny">{w[2]}</span><h3>{w[0]}</h3><span className="nb-muted">{w[1]}</span></a>)}</div></section>
 <LatestWriting/>
 <div className="nb-contact"><Contact/></div>
 </main><footer className="nb-footer"><span>running out of excuses ❤️</span><span>© {new Date().getFullYear()}</span></footer></div>

 </div></div>
}
