import { useState } from 'react';
import { Link } from 'react-router';
import { theaters } from '../../backend/shared/catalog.js';
import { nowShowing } from '../lib/movies';

const cities = [...new Set(theaters.map((t) => t.city))].sort();

export default function Theaters() {
  const [city, setCity] = useState('');

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <title>Theaters | QuickShow</title>
      <h1 className="text-5xl sm:text-6xl">Theaters</h1>
      <div role="group" aria-label="City" className="mt-8 flex flex-wrap gap-2">
        {['', ...cities].map((name) => (
          <button key={name} className="chip" aria-pressed={city === name} onClick={() => setCity(name)}>
            {name || 'All cities'}
          </button>
        ))}
      </div>

      <ul className="mt-10">
        {theaters.filter((t) => !city || t.city === city).map((theater) => (
          <li key={theater.id} className="grid gap-x-10 gap-y-4 border-t-[1.5px] border-ink py-7 md:grid-cols-2">
            <div>
              <h2 className="text-2xl sm:text-3xl">{theater.name}</h2>
              <p className="mt-1">{theater.address}, {theater.city}</p>
              <p className="mt-3">{theater.facilities.join(', ')}</p>
            </div>
            <div>
              <p>Shows every day at <strong>{theater.showtimes.join(', ')}</strong></p>
              <p className="mt-4">Book here:</p>
              <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                {nowShowing.map((movie) => (
                  <li key={movie.id}>
                    <Link className="link" to={`/booking/${movie.id}?theater=${theater.id}`}>{movie.title.split(':')[0]}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
