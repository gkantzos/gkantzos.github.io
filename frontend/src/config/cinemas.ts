export const cinemaLayouts: Record<
  string,
  {
    name: string;
    location: string;
    timeZone: string;
    rows: number;
    halls: number;
    leftSeats: number;
    centerSeats: number;
    rightSeats: number;
  }
> = {
  StarAvenue: {
    name: 'Star Avenue',
    location: 'Los Angeles',
    timeZone: 'America/Los_Angeles',
    rows: 18,
    halls: 9,
    leftSeats: 3,
    centerSeats: 11,
    rightSeats: 3,
  },
  CinemaBlvd: {
    name: 'Cinema Boulevard',
    location: 'New York',
    timeZone: 'America/New_York',
    rows: 16,
    halls: 8,
    leftSeats: 3,
    centerSeats: 11,
    rightSeats: 3,
  },
};

export function capacity(id: string) {
  const c = cinemaLayouts[id];
  return c.halls * c.rows * (c.leftSeats + c.centerSeats + c.rightSeats);
}
