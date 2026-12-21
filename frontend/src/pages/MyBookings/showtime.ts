import { cinemaLayouts } from '../../config/cinemas';

const clocks = new Map<string, Intl.DateTimeFormat>();

export function beforeShow(booking: { cinemaId: string; date: string; time: string }, now: number) {
  const timeZone = cinemaLayouts[booking.cinemaId]?.timeZone;
  if (!timeZone) return false;
  let clock = clocks.get(timeZone);
  if (!clock) {
    clock = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    clocks.set(timeZone, clock);
  }
  const { year, month, day, hour, minute } = Object.fromEntries(
    clock.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  // Both timestamps use the cinema's local YYYY-MM-DD and HH:mm.
  return (
    booking.date + 'T' + booking.time > year + '-' + month + '-' + day + 'T' + hour + ':' + minute
  );
}
