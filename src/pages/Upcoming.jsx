import { Link } from 'react-router';
import Still from '../components/Still';
import { canBook, comingSoon, daysUntil, formatDay } from '../lib/movies';

// An all-day event on release day in the visitor's own Google Calendar.
function calendarLink(movie) {
  const compact = (date) => date.replaceAll('-', '');
  const nextDay = new Date(Date.parse(movie.releaseDate) + 86_400_000).toISOString().slice(0, 10);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: `${movie.title} in cinemas`,
    dates: `${compact(movie.releaseDate)}/${compact(nextDay)}`,
    details: `${location.origin}/movie/${movie.id}`,
  })}`;
}

export default function Upcoming() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <title>Upcoming films | QuickShow</title>
      <h1 className="text-5xl sm:text-6xl">Upcoming films</h1>
      {comingSoon.length === 0 && <p className="mt-6">No release dates yet. <Link to="/movies" className="link">See what is showing now</Link></p>}
      <ul className="mt-10">
        {comingSoon.map((movie) => {
          const days = daysUntil(movie.releaseDate);
          return (
            <li key={movie.id} className="grid items-center gap-x-8 gap-y-4 border-t-[1.5px] border-ink py-6 sm:grid-cols-[16rem_1fr] lg:grid-cols-[10rem_16rem_1fr]">
              <p className="sm:col-span-2 lg:col-span-1">
                <span className="text-2xl font-extrabold">{formatDay(movie.releaseDate, { day: 'numeric', month: 'short' })}</span>
                <span className="ml-3 lg:ml-0 lg:block">{days === 1 ? 'Tomorrow' : `In ${days} days`}</span>
              </p>
              <Still movie={movie} sizes="(min-width: 40rem) 16rem, 100vw" />
              <div>
                <h2 className="text-2xl sm:text-3xl"><Link to={`/movie/${movie.id}`} className="hover:underline">{movie.title}</Link></h2>
                <p className="mt-2 max-w-prose">{movie.description}</p>
                <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                  {canBook(movie) && <Link to={`/booking/${movie.id}`} className="link">Book opening day</Link>}
                  <Link to={`/movie/${movie.id}`} className="link">Trailer and cast</Link>
                  <a href={calendarLink(movie)} target="_blank" rel="noreferrer" className="link">Add to Google Calendar</a>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
