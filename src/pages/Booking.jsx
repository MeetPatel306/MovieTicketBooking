import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { MAX_SEATS, SEAT_ROWS, SEATS_PER_ROW, theaters, TICKET_PRICE } from '../../backend/shared/catalog.js';
import { bookingDates, isBookable, isReleased } from '../../backend/shared/shows.js';
import { NotFound } from '../App';
import Still, { Scene } from '../components/Still';
import Ticket from '../components/Ticket';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { canBook, findMovie, formatDay, runtime, rupees } from '../lib/movies';
import { downloadTicket } from '../lib/ticketPdf';

const cities = [...new Set(theaters.map((t) => t.city))].sort();
const SEAT_REFRESH_MS = 10_000;

export default function Booking() {
  const movie = findMovie(useParams().movieId);
  if (!movie || !canBook(movie)) return <NotFound what="show" />;
  return <BookingSteps key={movie.id} movie={movie} />;
}

function BookingSteps({ movie }) {
  const [show, setShow] = useState(null); // { theater, date, time }
  const [seats, setSeats] = useState([]);
  const [step, setStep] = useState('show');
  const [notice, setNotice] = useState('');
  const [booking, setBooking] = useState(null);
  const top = useRef(null);

  const go = (next, message = '') => {
    setNotice(message);
    setStep(next);
    // Move screen readers and keyboards to the new step as well.
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      top.current?.focus({ preventScroll: true });
    });
  };

  const dropSeats = useCallback((taken) => {
    setSeats((chosen) => chosen.filter((s) => !taken.includes(s)));
    setNotice(`Just booked by someone else: ${taken.join(', ')}. Choose other seats.`);
  }, []);

  return (
    <div ref={top} tabIndex={-1} className="outline-none">
      <title>{`Book ${movie.title} | QuickShow`}</title>
      {step === 'show' && (
        <ChooseShow
          movie={movie}
          show={show}
          onChoose={(next) => {
            setShow(next);
            setSeats([]);
            go('seats');
          }}
        />
      )}
      {step === 'seats' && (
        <ChooseSeats
          movie={movie}
          show={show}
          seats={seats}
          setSeats={setSeats}
          onTaken={dropSeats}
          notice={notice}
          setNotice={setNotice}
          onBack={() => go('show')}
          onNext={() => go('pay')}
        />
      )}
      {step === 'pay' && (
        <Pay
          movie={movie}
          show={show}
          seats={seats}
          onBack={() => go('seats')}
          onTaken={(taken) => {
            go('seats');
            dropSeats(taken);
          }}
          onBooked={(bookingId) => {
            setBooking({
              bookingId,
              moviename: movie.title,
              theater: show.theater.name,
              date: show.date,
              time: show.time,
              selectedseatname: seats,
              totalamount: seats.length * TICKET_PRICE,
            });
            go('done');
          }}
        />
      )}
      {step === 'done' && <Booked booking={booking} />}
    </div>
  );
}

function ChooseShow({ movie, show, onChoose }) {
  const [params] = useSearchParams();
  const wanted = theaters.find((t) => t.id === params.get('theater'));
  const dates = bookingDates().filter((d) => isReleased(movie, d));
  const [date, setDate] = useState(show?.date ?? dates[0]);
  const [city, setCity] = useState(show?.theater.city ?? wanted?.city ?? cities[0]);
  const inCity = theaters.filter((t) => t.city === city).sort((a, b) => (b === wanted) - (a === wanted));

  return (
    <div className="page py-10">
      <div className="grid items-center gap-x-6 gap-y-4 sm:grid-cols-[14rem_1fr]">
        <div className="hidden sm:block"><Still movie={movie} sizes="14rem" eager /></div>
        <div>
          <h1 className="text-4xl sm:text-5xl">{movie.title}</h1>
          <p className="mt-2 text-haze">{movie.language}, {movie.genre.join(', ').toLowerCase()}{movie.duration && `, ${runtime(movie.duration)}`}</p>
        </div>
      </div>

      <div role="group" aria-label="Date" className="mt-8 flex gap-2 overflow-x-auto pb-2">
        {dates.map((d) => (
          <button key={d} className="chip shrink-0" aria-pressed={d === date} onClick={() => setDate(d)}>
            {d === bookingDates()[0] ? 'Today' : formatDay(d)}
          </button>
        ))}
      </div>
      <div role="group" aria-label="City" className="mt-3 flex flex-wrap gap-2">
        {cities.map((name) => (
          <button key={name} className="chip" aria-pressed={name === city} onClick={() => setCity(name)}>{name}</button>
        ))}
      </div>

      <h2 className="mt-10 text-2xl">Choose a show</h2>
      <ul className="mt-4 space-y-4">
        {inCity.map((theater) => {
          const open = theater.showtimes.some((time) => isBookable(date, time));
          return (
            <li key={theater.id} className="panel grid gap-x-10 gap-y-4 p-5 sm:p-6 md:grid-cols-[1fr_1.4fr]">
              <div>
                <h3 className="text-xl">{theater.name}</h3>
                <p className="text-haze">{theater.address}</p>
              </div>
              <div>
                <div className="flex flex-wrap gap-2">
                  {theater.showtimes.map((time) => (
                    <button
                      key={time}
                      className="chip"
                      disabled={!isBookable(date, time)}
                      onClick={() => onChoose({ theater, date, time })}
                    >
                      {time}
                    </button>
                  ))}
                </div>
                {!open && <p className="mt-3">No more shows today. Choose another date.</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const showBody = (movie, show) => ({
  moviename: movie.title,
  theater: show.theater.name,
  date: show.date,
  time: show.time,
});

function ChooseSeats({ movie, show, seats, setSeats, onTaken, notice, setNotice, onBack, onNext }) {
  const [booked, setBooked] = useState(null);
  const [error, setError] = useState('');
  const chosen = useRef(seats);
  useEffect(() => { chosen.current = seats; }, [seats]);

  // Ask the server again every few seconds, so seats sold meanwhile turn grey here.
  useEffect(() => {
    let current = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const { bookedSeats } = await api('/get-show-bookings', { method: 'POST', body: showBody(movie, show) });
        if (!current) return;
        setBooked(bookedSeats);
        setError('');
        const lost = chosen.current.filter((s) => bookedSeats.includes(s));
        if (lost.length) onTaken(lost);
      } catch (err) {
        if (current) setError(err.message);
      }
    };
    load();
    const timer = setInterval(load, SEAT_REFRESH_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [movie, show, onTaken]);

  const toggle = (seat) => {
    if (seats.includes(seat)) {
      setSeats(seats.filter((s) => s !== seat));
      setNotice('');
    } else if (seats.length === MAX_SEATS) {
      setNotice(`You can book up to ${MAX_SEATS} seats at a time.`);
    } else {
      setSeats([...seats, seat]);
      setNotice('');
    }
  };

  return (
    <div className="overflow-hidden pb-4 pt-8">
      <div className="mx-auto max-w-2xl px-4">
        <h1 className="text-3xl sm:text-4xl">Choose your seats</h1>
        <p className="mt-2 text-haze">
          {movie.title}, {show.theater.name}, {formatDay(show.date)} at {show.time}.{' '}
          <button className="link" onClick={onBack}>Change show</button>
        </p>

        <div className="relative mt-6">
          <div className="screen">
            <Scene movie={movie} className="screen-glow pointer-events-none absolute! inset-x-0 top-24 h-64 sm:top-44" />
            <Scene movie={movie} />
          </div>

          {booked ? (
            <div role="group" aria-label="Seats, row A is nearest the screen" className="relative mx-auto max-w-lg space-y-1.5">
              {SEAT_ROWS.map((row) => (
                <div key={row} className="grid grid-cols-[1.25rem_repeat(5,1fr)_0.75rem_repeat(5,1fr)] items-center gap-1 sm:gap-1.5">
                  <span aria-hidden="true" className="text-sm font-semibold text-haze">{row}</span>
                  {Array.from({ length: SEATS_PER_ROW }, (_, i) => {
                    const seat = `${row}${i + 1}`;
                    const taken = booked.includes(seat);
                    return (
                      <button
                        key={seat}
                        className="seat"
                        style={i === SEATS_PER_ROW / 2 ? { gridColumnStart: 8 } : undefined}
                        disabled={taken}
                        aria-pressed={seats.includes(seat)}
                        aria-label={`Seat ${seat}${taken ? ', booked' : ''}`}
                        onClick={() => toggle(seat)}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            !error && <p role="status" className="relative py-24 text-center">Checking which seats are free…</p>
          )}
        </div>

        {error && <p role="alert" className="relative mt-6 font-semibold text-gold">{error} Trying again by itself.</p>}

        <ul className="relative mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          {[['Free', 'bg-[#454b7a]'], ['Yours', 'bg-gold'], ['Booked', 'border border-rail']].map(([label, look]) => (
            <li key={label} className="flex items-center gap-2"><span className={`size-4 rounded-t ${look}`} />{label}</li>
          ))}
        </ul>

        <p role="status" className="relative mt-6 min-h-6 font-semibold text-gold">{notice}</p>
        <div className="relative mt-2 flex flex-wrap items-center justify-between gap-4">
          <p className="text-lg">
            {seats.length ? <><strong>{seats.join(', ')}</strong>, {rupees(seats.length * TICKET_PRICE)}</> : `${rupees(TICKET_PRICE)} a seat`}
          </p>
          <button className="btn" disabled={!seats.length} onClick={onNext}>Go to payment</button>
        </div>
      </div>
    </div>
  );
}

function Pay({ movie, show, seats, onBack, onTaken, onBooked }) {
  const { authed } = useAuth();
  const [method, setMethod] = useState('card');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const total = rupees(seats.length * TICKET_PRICE);

  const pay = async (event) => {
    event.preventDefault();
    const paymentDetails = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      const { bookingId } = await authed('/create-booking', {
        method: 'POST',
        body: { ...showBody(movie, show), selectedseatname: seats, paymentMethod: method, paymentDetails },
      });
      onBooked(bookingId);
    } catch (err) {
      if (err.conflictSeats) return onTaken(err.conflictSeats);
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="page py-10"><div className="mx-auto max-w-xl">
      <h1 className="text-4xl sm:text-5xl">Payment</h1>
      <p className="mt-4 text-lg text-haze">
        <strong className="text-light">{movie.title}</strong>, {show.theater.name}, {formatDay(show.date)} at {show.time}. Seats {seats.join(', ')}.{' '}
        {!busy && <button className="link" onClick={onBack}>Change seats</button>}
      </p>

      <form onSubmit={pay} className="panel mt-8 space-y-5 p-5 sm:p-7">
        <div role="group" aria-label="Pay with" className="flex gap-2">
          {[['card', 'Card'], ['upi', 'UPI']].map(([key, label]) => (
            <button key={key} type="button" className="chip" aria-pressed={method === key} onClick={() => setMethod(key)}>{label}</button>
          ))}
        </div>
        <p className="rounded-xl border border-gold/50 p-4">
          This is a pretend payment and no money is taken. Do not type a real card or UPI ID.{' '}
          {method === 'card' ? 'The test card is filled in for you.' : 'A test ID is filled in for you.'}
        </p>

        {method === 'card' ? (
          <div key="card" className="grid grid-cols-2 gap-4">
            <label className="col-span-2">
              Card number
              <input name="cardNumber" inputMode="numeric" autoComplete="off" required maxLength={19} pattern="[\d\s\-]{16,19}" title="16 digits" defaultValue="4111 1111 1111 1111" className="field" />
            </label>
            <label>
              Expiry, month/year
              <input name="expiry" autoComplete="off" required maxLength={5} pattern="(0[1-9]|1[0-2])/\d\d" title="Like 08/29" defaultValue={`12/${(new Date().getFullYear() + 3) % 100}`} className="field" />
            </label>
            <label>
              CVV
              <input name="cvv" inputMode="numeric" autoComplete="off" required maxLength={3} pattern="\d{3}" title="3 digits" defaultValue="123" className="field" />
            </label>
          </div>
        ) : (
          <label key="upi" className="block">
            UPI ID
            <input name="upiId" autoComplete="off" required maxLength={100} pattern="[\w.\-]+@[\w.\-]+" title="Like name@bank" defaultValue="test@upi" className="field" />
          </label>
        )}

        {error && <p role="alert" className="font-semibold text-stop">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Booking your seats…' : `Pay ${total}`}</button>
        <p className="text-haze">You can cancel up to 2 hours before the show.</p>
      </form>
    </div></div>
  );
}

function Booked({ booking }) {
  const { user } = useAuth();
  const [error, setError] = useState('');
  return (
    <div className="page max-w-4xl py-12">
      <h1 className="text-4xl sm:text-5xl">Your seats are booked</h1>
      <div className="mt-8"><Ticket booking={booking} /></div>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <button
          className="btn"
          onClick={() => downloadTicket(booking, user.name).catch(() => setError('The ticket could not be made. Try again from My tickets.'))}
        >
          Download PDF
        </button>
        <Link to="/profile" className="link">See all my tickets</Link>
      </div>
      {error && <p role="alert" className="mt-4 font-semibold text-stop">{error}</p>}
    </div>
  );
}
