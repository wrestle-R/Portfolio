import {useEffect, useId, useRef, useState} from 'react';

const dateFormat = new Intl.DateTimeFormat('en', {dateStyle: 'long', timeZone: 'UTC'});

export default function ContributionCalendar({days}) {
  const calendar = useRef(null);
  const tooltipId = useId();
  const instructionsId = useId();
  const [focused, setFocused] = useState(days.length - 1);
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!active) return;
    const dismiss = () => setActive(null);
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [active]);

  function show(index, cell) {
    const bounds = calendar.current.parentElement.getBoundingClientRect();
    const rect = cell.getBoundingClientRect();
    const below = rect.top < 80;
    setActive({
      index,
      left: Math.max(110, Math.min(bounds.width - 110, rect.left - bounds.left + rect.width / 2)),
      top: (below ? rect.bottom + 10 : rect.top - 10) - bounds.top,
      below,
    });
  }

  function navigate(event, index) {
    if (event.key === 'Escape') {
      setActive(null);
      return;
    }
    const targets = {ArrowLeft: index - 7, ArrowRight: index + 7, ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: days.length - 1};
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(days.length - 1, targets[event.key]));
    setFocused(next);
    calendar.current.children[next]?.focus({preventScroll: true});
  }

  const day = active ? days[active.index] : null;
  return <div className="nb-calendar-wrap">
    <span className="sr-only" id={instructionsId}>Use the arrow keys to explore days. Home and End jump to the first and last day. Escape hides the tooltip.</span>
    <div ref={calendar} className="nb-calendar" role="group" aria-label="Contribution calendar, oldest to newest" aria-describedby={instructionsId} onPointerLeave={() => setActive(null)}>
      {days.map((day, index) => {
        const count = `${day.count} ${day.count === 1 ? 'contribution' : 'contributions'}`;
        return <span key={day.date} role="img" tabIndex={focused === index ? 0 : -1}
          data-date={day.date} data-count={day.count}
          data-level={day.count === 0 ? 0 : day.count < 3 ? 1 : day.count < 6 ? 2 : day.count < 9 ? 3 : 4}
          aria-label={`${count} on ${dateFormat.format(new Date(`${day.date}T00:00:00Z`))}`}
          aria-describedby={active?.index === index ? tooltipId : undefined}
          onPointerEnter={event => show(index, event.currentTarget)}
          onClick={event => show(index, event.currentTarget)}
          onFocus={event => {setFocused(index); show(index, event.currentTarget);}}
          onBlur={() => setActive(null)} onKeyDown={event => navigate(event, index)}/>;
      })}
    </div>
    {day && <div id={tooltipId} role="tooltip" className={`nb-calendar-tooltip${active.below ? ' nb-calendar-tooltip-below' : ''}`} style={{left: active.left, top: active.top}}>
      <strong>{day.count} {day.count === 1 ? 'contribution' : 'contributions'}</strong>
      <span>{dateFormat.format(new Date(`${day.date}T00:00:00Z`))}</span>
    </div>}
  </div>;
}
