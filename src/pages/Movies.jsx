import { Link, useSearchParams } from 'react-router';
import Still from '../components/Still';
import { canBook, comingSoon, formatDay, nowShowing, runtime } from '../lib/movies';

const genres = [...new Set(nowShowing.flatMap((m) => m.genre))].sort();
const languages = [...new Set(nowShowing.map((m) => m.language))].sort();

const sorts = {
  newest: ['Newest first', () => 0], // nowShowing is already in this order
  title: ['Title, A to Z', (a, b) => a.title.localeCompare(b.title)],
  shortest: ['Shortest first', (a, b) => a.duration - b.duration],
};

export default function Movies() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const genre = params.get('genre') ?? '';
  const language = params.get('language') ?? '';
  const sort = sorts[params.get('sort')] ? params.get('sort') : 'newest';

  const set = (key) => (event) =>
    setParams(
      (prev) => {
        if (event.target.value) prev.set(key, event.target.value);
        else prev.delete(key);
        return prev;
      },
      { replace: true }
    );

  // A search also looks through upcoming films; browsing shows only what can be seen today.
  const words = q.trim().toLowerCase();
  const films = (words ? [...nowShowing, ...comingSoon] : nowShowing)
    .filter((m) => [m.title, m.director, ...m.cast, ...m.genre].join(' ').toLowerCase().includes(words))
    .filter((m) => (!genre || m.genre.includes(genre)) && (!language || m.language === language))
    .sort(sorts[sort][1]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <title>Movies now showing | QuickShow</title>
      <h1 className="text-5xl sm:text-6xl">Movies</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <label>
          Search
          <input type="search" value={q} onChange={set('q')} placeholder="Film, actor or director" className="field" />
        </label>
        <Select label="Genre" value={genre} onChange={set('genre')} options={[['', 'Any genre'], ...genres.map((g) => [g, g])]} />
        <Select label="Language" value={language} onChange={set('language')} options={[['', 'Any language'], ...languages.map((l) => [l, l])]} />
        <Select label="Order" value={sort} onChange={set('sort')} options={Object.entries(sorts).map(([key, [label]]) => [key, label])} />
      </div>

      <p role="status" className="mt-6">
        {films.length === 0
          ? 'No film matches. Try fewer filters or another spelling.'
          : `${films.length} ${films.length === 1 ? 'film' : 'films'}`}
      </p>

      <ul className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2">
        {films.map((movie) => (
          <li key={movie.id}>
            <Link to={`/movie/${movie.id}`} className="group block">
              <Still movie={movie} sizes="(min-width: 40rem) 34rem, 100vw" />
              <h2 className="mt-4 text-2xl group-hover:underline sm:text-3xl">{movie.title}</h2>
            </Link>
            <p className="mt-1">
              {movie.language}, {movie.genre.join(', ').toLowerCase()}
              {movie.duration && `, ${runtime(movie.duration)}`}
            </p>
            {!canBook(movie) ? (
              <p className="mt-3 font-semibold">In cinemas {formatDay(movie.releaseDate, { day: 'numeric', month: 'long' })}</p>
            ) : (
              <Link to={`/booking/${movie.id}`} className="btn mt-4">Book tickets</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <label>
      {label}
      <select value={value} onChange={onChange} className="field">
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}
