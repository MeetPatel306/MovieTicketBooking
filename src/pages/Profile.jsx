import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { isCancellable, showStart } from '../../backend/shared/shows.js';
import Ticket from '../components/Ticket';
import { useAuth } from '../lib/auth';
import { rupees } from '../lib/movies';
import { downloadTicket } from '../lib/ticketPdf';

export default function Profile() {
  const { user, save, authed } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [now] = useState(Date.now);

  useEffect(() => {
    let current = true;
    authed('/user-bookings').then(
      ({ data }) => current && (setBookings(data), setError('')),
      (err) => current && setError(err.message)
    );
    return () => { current = false; };
  }, [authed, reload]);

  const cancel = async (booking) => {
    if (!confirm(`Cancel ${booking.moviename}, seats ${booking.selectedseatname.join(', ')}? This cannot be undone.`)) return;
    setError('');
    try {
      await authed(`/cancel-booking/${booking.bookingId}`, { method: 'PATCH' });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  const download = (booking) =>
    downloadTicket(booking, user.name).catch(() => setError('The ticket could not be made. Check your connection and try again.'));

  const valid = bookings?.filter((b) => b.status !== 'cancelled') ?? [];
  const upcoming = valid.filter((b) => showStart(b.date, b.time) > now);
  const past = valid.filter((b) => !upcoming.includes(b));
  const cancelled = bookings?.filter((b) => b.status === 'cancelled') ?? [];
  const spent = valid.reduce((sum, b) => sum + b.totalamount, 0);
  const seats = valid.reduce((sum, b) => sum + b.selectedseatname.length, 0);

  const actions = (booking) => (
    <>
      <button className="btn btn-quiet min-h-11" onClick={() => download(booking)}>Download PDF</button>
      {isCancellable(booking.date, booking.time, now) && <button className="link text-stop" onClick={() => cancel(booking)}>Cancel booking</button>}
    </>
  );

  return (
    <div className="page max-w-5xl py-10">
      <title>My tickets | QuickShow</title>
      <h1 className="text-4xl sm:text-5xl">My tickets</h1>
      <Account user={user} save={save} authed={authed} />

      {error && (
        <p role="alert" className="mt-8 font-semibold text-stop">
          {error} {!bookings && <button className="link" onClick={() => setReload((n) => n + 1)}>Try again</button>}
        </p>
      )}
      {!bookings && !error && <p role="status" className="mt-10">Loading your tickets…</p>}

      {bookings?.length === 0 && (
        <div className="mt-12">
          <p className="text-xl">Your tickets will be here after you book a film.</p>
          <Link to="/movies" className="btn mt-6">Choose a film</Link>
        </div>
      )}
      {valid.length > 0 && <p className="mt-6 text-haze">{seats} {seats === 1 ? 'seat' : 'seats'} booked, {rupees(spent)} in total.</p>}

      {[['Coming up', upcoming, actions], ['Already shown', past, actions], ['Cancelled', cancelled, () => null]].map(
        ([title, list, render]) =>
          list.length > 0 && (
            <section key={title} className="mt-10">
              <h2 className="text-2xl sm:text-3xl">{title}</h2>
              <ul className="mt-4 space-y-5">
                {list.map((b) => <li key={b.bookingId}><Ticket booking={b}>{render(b)}</Ticket></li>)}
              </ul>
            </section>
          )
      )}
    </div>
  );
}

function Account({ user, save, authed }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  const rename = async (event) => {
    event.preventDefault();
    setError('');
    try {
      save(await authed('/profile', { method: 'PATCH', body: { name: new FormData(event.currentTarget).get('name') } }));
      setEditing(false);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mt-4">
      {editing ? (
        <form onSubmit={rename} className="flex flex-wrap items-end gap-4">
          <label>Your name<input name="name" defaultValue={user.name} required maxLength={60} autoComplete="name" autoFocus className="field" /></label>
          <button className="btn">Save name</button>
          <button type="button" className="link min-h-12" onClick={() => setEditing(false)}>Keep old name</button>
        </form>
      ) : (
        <p className="flex flex-wrap gap-x-6 gap-y-1">
          <span><strong>{user.name}</strong>, {user.email}</span>
          <button className="link" onClick={() => setEditing(true)}>Change name</button>
          <button className="link" onClick={() => save(null)}>Log out</button>
        </p>
      )}
      {error && <p role="alert" className="mt-2 font-semibold text-stop">{error}</p>}
    </div>
  );
}
