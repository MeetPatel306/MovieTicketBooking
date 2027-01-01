import { still } from '../lib/movies';

// The film's artwork, 16:9, for cards and lists.
export default function Still({ movie, sizes = '100vw', eager, className = '' }) {
  return (
    <img
      src={still(movie)}
      srcSet={`${still(movie, 'mqdefault')} 320w, ${still(movie)} 1280w`}
      sizes={sizes}
      width="1280"
      height="720"
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      className={`aspect-video w-full rounded-xl bg-panel object-cover ${className}`}
    />
  );
}

// A clean frame from the trailer, for large backgrounds. The box around it sets the size.
export function Scene({ movie, className = '' }) {
  return (
    <div aria-hidden="true" className={`scene ${className}`}>
      <img src={still(movie, `maxres${movie.scene}`)} width="1280" height="720" alt="" />
    </div>
  );
}
