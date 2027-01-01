import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../lib/auth';

const links = [
  ['/movies', 'Movies'],
  ['/theaters', 'Theaters'],
  ['/upcoming', 'Upcoming'],
];

const linkClass = ({ isActive }) =>
  `py-2 font-semibold underline-offset-8 hover:underline ${isActive ? 'underline decoration-[3px]' : ''}`;

export default function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const search = (event) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    navigate(q ? `/movies?q=${encodeURIComponent(q)}` : '/movies');
  };

  return (
    <header className="bg-ink text-paper">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 sm:gap-x-8 sm:px-8">
        <Link to="/" className="mr-auto text-2xl font-extrabold [font-stretch:125%] sm:mr-0">QuickShow</Link>
        <div className="order-last flex w-full gap-6 sm:order-none sm:mr-auto sm:w-auto">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>
          ))}
        </div>
        <form onSubmit={search} role="search" className="relative hidden md:block">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-3 size-5" aria-hidden="true" />
          <input
            name="q"
            type="search"
            aria-label="Search films, actors or directors"
            placeholder="Film, actor or director"
            className="h-11 w-60 border-[1.5px] border-paper/50 bg-transparent pl-10 pr-3 placeholder:text-paper/70"
          />
        </form>
        {user ? (
          <NavLink to="/profile" className={linkClass}>My tickets</NavLink>
        ) : (
          <NavLink to="/login" className={linkClass}>Log in</NavLink>
        )}
      </nav>
    </header>
  );
}
