import { runtime } from '../lib/movies';
import { Scene } from './Still';

// The film across the full width, its title and actions (`children`) on the dark side.
export default function Hero({ movie, children }) {
  return (
    <section className="relative isolate lg:flex lg:min-h-[36rem] lg:items-end">
      <div className="relative -z-10 h-60 overflow-hidden sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:left-1/4 lg:h-auto">
        <Scene key={movie.id} movie={movie} className="absolute inset-0" />
        <div className="absolute -inset-px bg-linear-to-t from-hall via-hall/20 to-transparent" />
        <div className="absolute -inset-px hidden bg-linear-to-r from-hall via-hall/60 via-25% to-transparent to-55% lg:block" />
      </div>
      <div className="page -mt-12 pb-10 lg:mt-0 lg:pt-24">
        <h1 className="max-w-2xl text-4xl sm:text-6xl">{movie.title}</h1>
        <p className="mt-4 font-semibold">
          {movie.language}, {movie.genre.join(', ').toLowerCase()}
          {movie.duration && `, ${runtime(movie.duration)}`}
        </p>
        <p className="mt-2 max-w-xl text-lg text-haze">{movie.description}</p>
        {children}
      </div>
    </section>
  );
}
