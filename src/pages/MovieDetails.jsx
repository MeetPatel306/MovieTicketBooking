import { PlayIcon } from '@heroicons/react/24/solid';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { NotFound } from '../App';
import Still from '../components/Still';
import { canBook, findMovie, formatDay, runtime } from '../lib/movies';

export default function MovieDetails() {
  const { id } = useParams();
  const movie = findMovie(id);
  if (!movie) return <NotFound what="film" />;

  const released = formatDay(movie.releaseDate, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <title>{`${movie.title} | QuickShow`}</title>
      <Trailer key={movie.id} movie={movie} />

      <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <h1 className="text-5xl sm:text-7xl">{movie.title}</h1>
          <p className="mt-5 max-w-prose text-xl">{movie.description}</p>
          {canBook(movie) ? (
            <Link to={`/booking/${movie.id}`} className="btn mt-8">Book tickets</Link>
          ) : (
            <p className="mt-8 font-semibold">In cinemas {released}. Booking opens 6 days before.</p>
          )}
        </div>
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-6 gap-y-3 bg-slip p-6">
          {[
            ['Director', movie.director],
            ['Cast', movie.cast.join(', ')],
            ['Language', movie.language],
            ['Genre', movie.genre.join(', ')],
            ['Length', movie.duration ? runtime(movie.duration) : 'Not announced'],
            ['Release', released],
          ].map(([term, detail]) => (
            <div key={term} className="contents">
              <dt>{term}</dt>
              <dd className="font-semibold">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

// YouTube's player is heavy and sets cookies, so it loads only after a click.
function Trailer({ movie }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${movie.trailer}?autoplay=1&rel=0`}
        title={`${movie.title} trailer`}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        className="aspect-video w-full bg-house"
      />
    );
  }
  return (
    <button onClick={() => setPlaying(true)} className="relative block w-full">
      <Still movie={movie} eager />
      <span className="btn btn-gold absolute bottom-4 left-4 sm:bottom-8 sm:left-8">
        <PlayIcon className="size-5" aria-hidden="true" /> Play trailer
      </span>
    </button>
  );
}
