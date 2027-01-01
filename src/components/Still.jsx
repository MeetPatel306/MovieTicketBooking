import { still } from '../lib/movies';

// A 16:9 picture from the film's official trailer.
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
      className={`aspect-video w-full bg-house object-cover ${className}`}
    />
  );
}
