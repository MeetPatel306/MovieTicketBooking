import { formatDay, rupees } from '../lib/movies';

// `children` holds the actions for this ticket (download, cancel).
export default function Ticket({ booking, children }) {
  const cancelled = booking.status === 'cancelled';
  return (
    <article className="ticket">
      <div className="p-5 sm:p-6">
        <h3 className={`text-2xl ${cancelled ? 'text-haze line-through' : ''}`}>{booking.moviename}</h3>
        <p className="mt-2 font-semibold">{booking.theater}</p>
        <p className="text-haze">
          {formatDay(booking.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, {booking.time}
        </p>
        {children && <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">{children}</div>}
      </div>
      <div className="ticket-stub p-5 sm:p-6">
        <p className="text-sm text-haze">{booking.selectedseatname.length === 1 ? 'Seat' : 'Seats'}</p>
        <p className={`text-xl font-bold leading-tight ${cancelled ? 'text-haze' : 'text-gold'}`}>{booking.selectedseatname.join(', ')}</p>
        <p className="mt-3">{rupees(booking.totalamount)}{cancelled && ', refunded'}</p>
        <p className="mt-3 break-all text-xs text-haze">{booking.bookingId}</p>
      </div>
    </article>
  );
}
