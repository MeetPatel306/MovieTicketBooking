import { Link } from 'react-router';
import { canBook, formatDay, isOut } from '../lib/movies';
import Still from './Still';

export const filmGrid = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4';

export default function FilmCard({ movie }) {
  return (
    <li className="flex flex-col">
      <Link to={`/movie/${movie.id}`} className="group block">
        <span className="block overflow-hidden rounded-xl">
          <Still movie={movie} sizes="(min-width: 64rem) 19rem, 50vw" className="transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
        </span>
        <h3 className="mt-3 text-lg leading-tight group-hover:text-glow sm:text-xl">{movie.title}</h3>
      </Link>
      <p className="mt-1 mb-4 text-sm text-haze sm:text-base">
        {isOut(movie)
          ? `${movie.language}, ${movie.genre.slice(0, 2).join(', ').toLowerCase()}`
          : `${formatDay(movie.releaseDate, { day: 'numeric', month: 'long', year: 'numeric' })}, ${movie.language}`}
      </p>
      <Link to={canBook(movie) ? `/booking/${movie.id}` : `/movie/${movie.id}`} className="btn btn-quiet mt-auto px-3">
        {canBook(movie) ? 'Book tickets' : 'See details'}
        <span className="sr-only">: {movie.title}</span>
      </Link>
    </li>
  );
}
