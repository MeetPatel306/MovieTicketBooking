import { useEffect, useSyncExternalStore } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import { slow } from './lib/api';
import { RequireLogin } from './lib/auth';
import AuthForm from './pages/AuthForm';
import Booking from './pages/Booking';
import Home from './pages/Home';
import MovieDetails from './pages/MovieDetails';
import Movies from './pages/Movies';
import Profile from './pages/Profile';
import Theaters from './pages/Theaters';
import Upcoming from './pages/Upcoming';

export default function App() {
  const { pathname } = useLocation();
  const isSlow = useSyncExternalStore(slow.subscribe, slow.get);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="btn fixed left-2 top-2 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
      <Navbar />
      <main id="main" className="grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
          <Route path="/theaters" element={<Theaters />} />
          <Route path="/upcoming" element={<Upcoming />} />
          <Route path="/login" element={<AuthForm key="login" mode="login" />} />
          <Route path="/signup" element={<AuthForm key="signup" mode="signup" />} />
          <Route path="/booking/:movieId" element={<RequireLogin><Booking /></RequireLogin>} />
          <Route path="/profile" element={<RequireLogin><Profile /></RequireLogin>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center">
        {isSlow && (
          <p className="bg-marigold px-5 py-3 font-semibold text-ink">
            The server is waking up after a quiet spell. This can take up to a minute.
          </p>
        )}
      </div>
    </div>
  );
}

export function NotFound({ what = 'page' }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24 sm:px-8">
      <title>Not found | QuickShow</title>
      <h1 className="text-5xl">This {what} is not here</h1>
      <p className="mt-4 mb-8">The link may be old, or the film may have left cinemas.</p>
      <Link to="/movies" className="btn">See what is showing</Link>
    </div>
  );
}
