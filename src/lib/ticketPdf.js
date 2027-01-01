import { formatDay } from './movies';

// White paper and dark ink: cheap to print and easy to scan.
const INK = [15, 17, 34];
const VIOLET = [106, 88, 240];

// Both libraries are big, so they load only when someone downloads a ticket.
export async function downloadTicket(booking, name) {
  const [{ jsPDF }, { default: QRCode }] = await Promise.all([import('jspdf'), import('qrcode')]);
  const qr = await QRCode.toDataURL(booking.bookingId, { margin: 1, width: 400, color: { dark: '#0f1122', light: '#ffffff' } });

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [210, 90], compress: true });
  doc.setFillColor(...VIOLET).rect(0, 0, 210, 4, 'F');
  doc.setTextColor(...INK).setDrawColor(...INK);
  doc.setLineWidth(0.5).setLineDashPattern([1.5, 1.5], 0).line(150, 4, 150, 90);

  doc.setFont('helvetica', 'bold').setFontSize(24);
  const title = doc.splitTextToSize(booking.moviename, 130).slice(0, 2);
  doc.text(title, 10, 20);
  let y = 20 + title.length * 10;

  const row = (label, value) => {
    doc.setFont('helvetica', 'normal').setFontSize(10).text(label, 10, y);
    doc.setFont('helvetica', 'bold').setFontSize(13).text(String(value), 36, y);
    y += 8;
  };
  row('Cinema', booking.theater);
  row('Date', formatDay(booking.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  row('Time', booking.time);
  row('Name', name);
  // The PDF's built-in fonts have no rupee sign.
  row('Paid', `Rs. ${booking.totalamount.toLocaleString('en-IN')}`);

  doc.setFont('helvetica', 'normal').setFontSize(8).text('QuickShow demo ticket. Not valid at a real cinema.', 10, 84);

  doc.addImage(qr, 'PNG', 160, 8, 40, 40);
  doc.setFontSize(10).text('Seats', 180, 54, { align: 'center' });
  doc.setFont('helvetica', 'bold').setFontSize(16);
  doc.text(doc.splitTextToSize(booking.selectedseatname.join(', '), 52), 180, 62, { align: 'center' });
  doc.setFont('helvetica', 'normal').setFontSize(7).text(booking.bookingId, 180, 84, { align: 'center' });

  doc.save(`QuickShow-${booking.bookingId}.pdf`);
}
