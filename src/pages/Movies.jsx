import { useSearchParams } from 'react-router';
import FilmCard, { filmGrid } from '../components/FilmCard';
import { comingSoon, nowShowing } from '../lib/movies';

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
    <div className="page py-10">
      <title>Movies now showing | QuickShow</title>
      <h1 className="text-4xl sm:text-5xl">Movies</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <label>
          Search
          <input type="search" value={q} onChange={set('q')} placeholder="Film, actor or director" className="field" />
        </label>
        <Select label="Genre" value={genre} onChange={set('genre')} options={[['', 'Any genre'], ...genres.map((g) => [g, g])]} />
        <Select label="Language" value={language} onChange={set('language')} options={[['', 'Any language'], ...languages.map((l) => [l, l])]} />
        <Select label="Order" value={sort} onChange={set('sort')} options={Object.entries(sorts).map(([key, [label]]) => [key, label])} />
      </div>

      <p role="status" className="mt-6 text-haze">
        {films.length === 0
          ? 'No film matches. Try fewer filters or another spelling.'
          : `${films.length} ${films.length === 1 ? 'film' : 'films'}`}
      </p>

      <ul className={`mt-6 ${filmGrid}`}>{films.map((movie) => <FilmCard key={movie.id} movie={movie} />)}</ul>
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
