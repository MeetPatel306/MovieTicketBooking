import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../lib/auth';

const links = [
  ['/movies', 'Movies'],
  ['/theaters', 'Theaters'],
  ['/upcoming', 'Upcoming'],
];

const linkClass = ({ isActive }) =>
  `py-2 font-semibold border-b-2 hover:text-light ${isActive ? 'border-beam text-light' : 'border-transparent text-haze'}`;

export default function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const search = (event) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    navigate(q ? `/movies?q=${encodeURIComponent(q)}` : '/movies');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-rail/60 bg-hall max-sm:static">
      <nav aria-label="Main" className="page flex flex-wrap items-center gap-x-6 gap-y-1 py-2.5 sm:gap-x-8">
        <Link to="/" className="mr-auto flex items-center gap-2 text-2xl font-bold sm:mr-0">
          <img src="/favicon.svg" alt="" width="32" height="32" /> QuickShow
        </Link>
        <div className="order-last flex w-full gap-6 sm:order-none sm:mr-auto sm:w-auto">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>
          ))}
        </div>
        <form onSubmit={search} role="search" className="relative hidden md:block">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-3 size-5 text-haze" aria-hidden="true" />
          <input name="q" type="search" aria-label="Search films, actors or directors" placeholder="Film, actor or director" className="field mt-0 h-11 min-h-0 w-60 bg-panel pl-10" />
        </form>
        {user ? (
          <NavLink to="/profile" className={linkClass}>My tickets</NavLink>
        ) : (
          <Link to="/login" className="btn min-h-11 px-5">Log in</Link>
        )}
      </nav>
    </header>
  );
}
