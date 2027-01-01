export default function Footer() {
  return (
    <footer className="mt-20 border-t border-rail text-haze">
      <div className="page flex flex-wrap justify-between gap-x-12 gap-y-4 py-10 text-base">
        <p className="max-w-prose">
          QuickShow is a demo project by Meet Patel. Payments are pretend and tickets will not get you into a cinema.
          Film facts come from Wikipedia, pictures and trailers from YouTube. Release dates can change.
        </p>
        <a className="link" href="https://github.com/MeetPatel306/MovieTicketBooking">Source code on GitHub</a>
      </div>
    </footer>
  );
}
