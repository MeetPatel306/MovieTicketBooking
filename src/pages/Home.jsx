import { PlayIcon } from '@heroicons/react/24/solid';
import { useState } from 'react';
import { Link } from 'react-router';
import FilmCard, { filmGrid } from '../components/FilmCard';
import Hero from '../components/Hero';
import Still from '../components/Still';
import { comingSoon, nowShowing } from '../lib/movies';

export default function Home() {
  const [onScreen, setOnScreen] = useState(nowShowing[0]);

  return (
    <>
      <title>QuickShow: movie tickets for Ahmedabad, Bangalore, Delhi and Mumbai</title>

      <Hero movie={onScreen}>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/booking/${onScreen.id}`} className="btn">Book tickets</Link>
          <Link to={`/movie/${onScreen.id}?play`} className="btn btn-quiet"><PlayIcon className="size-5" aria-hidden="true" /> Play trailer</Link>
        </div>
        <div role="group" aria-label="Newest films" className="mt-8 grid max-w-2xl grid-cols-4 gap-2 sm:gap-3">
          {nowShowing.slice(0, 4).map((movie) => (
            <button
              key={movie.id}
              aria-label={movie.title}
              aria-pressed={movie === onScreen}
              onClick={() => setOnScreen(movie)}
              className="rounded-xl opacity-70 ring-gold ring-offset-2 ring-offset-hall hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2"
            >
              <Still movie={movie} eager sizes="10rem" />
            </button>
          ))}
        </div>
      </Hero>

      <section className="page pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 className="text-3xl sm:text-4xl">Now showing</h2>
          <Link to="/movies" className="link">All films</Link>
        </div>
        <p className="mt-2 text-haze">In Ahmedabad, Bangalore, Delhi and Mumbai</p>
        <ul className={`mt-6 ${filmGrid}`}>{nowShowing.slice(0, 8).map((movie) => <FilmCard key={movie.id} movie={movie} />)}</ul>
      </section>

      {comingSoon.length > 0 && (
        <section className="page pt-20">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <h2 className="text-3xl sm:text-4xl">Coming soon</h2>
            <Link to="/upcoming" className="link">All upcoming films</Link>
          </div>
          <ul className={`mt-6 ${filmGrid}`}>{comingSoon.slice(0, 4).map((movie) => <FilmCard key={movie.id} movie={movie} />)}</ul>
        </section>
      )}
    </>
  );
}
