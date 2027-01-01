import { PlayIcon } from '@heroicons/react/24/solid';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { NotFound } from '../App';
import Hero from '../components/Hero';
import { canBook, findMovie, formatDay, runtime } from '../lib/movies';

export default function MovieDetails() {
  const { id } = useParams();
  const movie = findMovie(id);
  return movie ? <Film key={movie.id} movie={movie} /> : <NotFound what="film" />;
}

function Film({ movie }) {
  const [params] = useSearchParams();
  const [playing, setPlaying] = useState(params.has('play'));
  const released = formatDay(movie.releaseDate, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <title>{`${movie.title} | QuickShow`}</title>

      {/* YouTube's player is heavy and sets cookies, so it loads only when asked for. */}
      {playing && (
        <div className="bg-black">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${movie.trailer}?autoplay=1&rel=0`}
            title={`${movie.title} trailer`}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            className="mx-auto aspect-video w-full max-w-[min(72rem,140vh)]"
          />
        </div>
      )}

      <Hero movie={movie}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {canBook(movie) && <Link to={`/booking/${movie.id}`} className="btn">Book tickets</Link>}
          <button className="btn btn-quiet" onClick={() => { setPlaying(!playing); window.scrollTo(0, 0); }}>
            {playing ? 'Close trailer' : <><PlayIcon className="size-5" aria-hidden="true" /> Play trailer</>}
          </button>
        </div>
        {!canBook(movie) && <p className="mt-5 font-semibold">In cinemas {released}. Booking opens 6 days before.</p>}
      </Hero>

      <div className="page">
        <dl className="panel grid gap-x-10 gap-y-6 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-4">
          {[
            ['Director', movie.director],
            ['Release', released],
            ['Length', movie.duration ? runtime(movie.duration) : 'Not announced'],
            ['Language', movie.language],
          ].map(([term, detail]) => (
            <div key={term}>
              <dt className="text-haze">{term}</dt>
              <dd className="text-lg font-semibold">{detail}</dd>
            </div>
          ))}
          <div className="sm:col-span-2 lg:col-span-4">
            <dt className="text-haze">Cast</dt>
            <dd className="text-lg font-semibold">{movie.cast.join(', ')}</dd>
          </div>
        </dl>
      </div>
    </>
  );
}
