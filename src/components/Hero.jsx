import { runtime } from '../lib/movies';
import { Scene } from './Still';

// The film across the full width, its title and actions (`children`) on the dark side.
export default function Hero({ movie, children }) {
  return (
    <section className="relative isolate lg:flex lg:min-h-[36rem] lg:items-end">
      <div className="relative -z-10 h-60 overflow-hidden sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:left-1/4 lg:h-auto">
        {/* The clip drops the faded edge pixels, which show as a line on scaled screens. */}
        <Scene key={movie.id} movie={movie} className="absolute inset-0 mask-b-from-40% [clip-path:inset(0_0_2px)] lg:mask-l-from-45% lg:[clip-path:inset(0_0_2px_2px)]" />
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
