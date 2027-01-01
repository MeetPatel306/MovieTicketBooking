import { useState } from 'react';
import { Link } from 'react-router';
import Still from '../components/Still';
import { comingSoon, formatDay, nowShowing } from '../lib/movies';

export default function Home() {
  const [onScreen, setOnScreen] = useState(nowShowing[0]);

  return (
    <>
      <title>QuickShow: movie tickets for Ahmedabad, Bangalore, Delhi and Mumbai</title>

      {/* The board outside the cinema: point at a title and its picture comes up. */}
      <section className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-4 pb-16 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="lg:order-last lg:sticky lg:top-8 lg:self-start">
          <Still movie={onScreen} eager sizes="(min-width: 64rem) 36rem, 100vw" />
          <p className="mt-3">{onScreen.description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-6">
            <Link to={`/booking/${onScreen.id}`} className="btn">Book {onScreen.title.split(':')[0]}</Link>
            <Link to={`/movie/${onScreen.id}`} className="link">Watch the trailer</Link>
          </div>
        </div>
        <div>
          <h1 className="text-lg font-semibold [font-stretch:100%]">Now showing in Ahmedabad, Bangalore, Delhi and Mumbai</h1>
          <ul className="mt-4">
            {nowShowing.map((movie) => (
              <li key={movie.id} className="border-t-[1.5px] border-ink last:border-b-[1.5px]">
                <Link
                  to={`/movie/${movie.id}`}
                  onMouseEnter={() => setOnScreen(movie)}
                  onFocus={() => setOnScreen(movie)}
                  className={`block py-3 text-[clamp(1.5rem,6vw,2.6rem)] font-extrabold leading-none [font-stretch:115%] ${
                    movie === onScreen ? 'bg-ink px-3 text-paper' : ''
                  }`}
                >
                  {movie.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {comingSoon.length > 0 && (
        <section className="bg-slip">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
            <h2 className="text-4xl sm:text-5xl">Coming soon</h2>
            <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-3">
              {comingSoon.slice(0, 3).map((movie) => (
                <li key={movie.id}>
                  <Link to={`/movie/${movie.id}`} className="group block">
                    <Still movie={movie} sizes="(min-width: 40rem) 22rem, 100vw" />
                    <span className="mt-3 block text-xl font-extrabold leading-tight group-hover:underline">{movie.title}</span>
                    <span>{formatDay(movie.releaseDate, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/upcoming" className="link mt-10 inline-block">All upcoming films</Link>
          </div>
        </section>
      )}
    </>
  );
}
