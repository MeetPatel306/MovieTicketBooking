export default function Footer() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-12 gap-y-4 px-4 py-10 text-base sm:px-8">
        <p className="max-w-prose">
          QuickShow is a demo project by Meet Patel. Payments are pretend and tickets will not get you into a cinema.
          Film facts come from Wikipedia, trailers from YouTube. Release dates can change.
        </p>
        <a className="link" href="https://github.com/MeetPatel306/MovieTicketBooking">Source code on GitHub</a>
      </div>
    </footer>
  );
}
