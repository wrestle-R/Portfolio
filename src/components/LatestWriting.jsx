import {useEffect, useState} from 'react';

const blogOrigin = 'https://blogs.russel.is-a.dev';
const fallback = {
  title: 'We fell in code in October',
  date: '2026-11-18T00:00:00Z',
  href: `${blogOrigin}/blog/we-fell-in-code-in-october/`,
  description: 'A month of projects, a hackathon and life in the village.',
};
const dateFormat = new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});

export default function LatestWriting() {
  const [post, setPost] = useState(fallback);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    async function refresh() {
      try {
        const response = await fetch(`${blogOrigin}/rss.xml`, {signal: controller.signal});
        if (!response.ok) return;
        const document = new DOMParser().parseFromString(await response.text(), 'application/xml');
        if (document.querySelector('parsererror')) return;
        const posts = [...document.querySelectorAll('channel > item')].flatMap(item => {
          const text = tag => item.querySelector(tag)?.textContent?.trim() || '';
          const date = new Date(text('pubDate'));
          const title = text('title');
          let url;
          try {url = new URL(text('link'));} catch {return [];}
          if (!title || !Number.isFinite(date.getTime()) || date > new Date() ||
            !['blogs.russel.is-a.dev', 'blogs.russeldanielpaul.is-a.dev'].includes(url.hostname) ||
            !url.pathname.startsWith('/blog/')) return [];
          const description = new DOMParser().parseFromString(text('description'), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
          return [{title, date: date.toISOString(), href: `${blogOrigin}${url.pathname}`, description}];
        }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
        if (!controller.signal.aborted && posts.length) setPost(posts[0]);
      } catch {
        // Keep the last verified post when the live feed cannot be reached.
      } finally {
        clearTimeout(timeout);
      }
    }
    refresh();
    return () => {controller.abort(); clearTimeout(timeout);};
  }, []);

  return <section className="nb-writing" id="writings">
    <div className="nb-section-top"><h2>Things I write down</h2><a href={`${blogOrigin}/`}>all posts</a></div>
    <a className="nb-post" href={post.href}>
      <span className="nb-post-symbol" aria-hidden="true">✎</span>
      <div><span className="nb-tiny"><time dateTime={post.date}>{dateFormat.format(new Date(post.date)).toUpperCase()}</time> / LATEST POST</span><h3>{post.title}</h3><p>{post.description}</p></div>
    </a>
  </section>;
}
