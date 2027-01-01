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
    <div className="page py-10">
      <title>Upcoming films | QuickShow</title>
      <h1 className="text-4xl sm:text-5xl">Upcoming films</h1>
      {comingSoon.length === 0 && <p className="mt-6">No release dates yet. <Link to="/movies" className="link">See what is showing now</Link></p>}
      <ul className="mt-8 space-y-5">
        {comingSoon.map((movie) => {
          const days = daysUntil(movie.releaseDate);
          return (
            <li key={movie.id} className="panel grid items-center gap-x-8 gap-y-4 p-4 sm:grid-cols-[18rem_1fr] sm:p-5">
              <Still movie={movie} sizes="(min-width: 40rem) 18rem, 100vw" />
              <div>
                <p className="font-semibold text-gold">
                  {formatDay(movie.releaseDate, { day: 'numeric', month: 'long', year: 'numeric' })}, {days === 1 ? 'tomorrow' : `in ${days} days`}
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl"><Link to={`/movie/${movie.id}`} className="hover:text-glow">{movie.title}</Link></h2>
                <p className="mt-2 max-w-prose text-haze">{movie.description}</p>
                <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {canBook(movie) && <Link to={`/booking/${movie.id}`} className="btn">Book opening day</Link>}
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
