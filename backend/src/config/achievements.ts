const tiers: [number, string, string, string][] = [
  [1, "First Frame", "Ticket", "Small popcorn"],
  [2, "Double Feature", "Film", "Soft drink"],
  [3, "Snack Break", "Popcorn", "Nachos"],
  [5, "Opening Weekend", "Star", "Popcorn and drink"],
  [7, "Scene Stealer", "Award", "Ice cream and drink"],
  [10, "Ticket Collector", "Clapperboard", "Free ticket"],
  [12, "Plot Twist", "Sparkles", "Large popcorn"],
  [15, "After Credits", "Medal", "Hot dog and drink"],
  [20, "Box Office Star", "Trophy", "Free ticket and popcorn"],
  [25, "Cinema Regular", "Award", "Snack combo for two"],
  [30, "Silver Screen", "Film", "Two free tickets"],
  [40, "Directors Cut", "Clapperboard", "Two tickets and two drinks"],
  [50, "Golden Reel", "Crown", "Movie night for two with snacks"],
  [60, "Premiere Guest", "Star", "Three free tickets"],
  [75, "Festival Favourite", "Trophy", "Movie night for three with snacks"],
  [90, "Screen Legend", "Medal", "Four free tickets"],
  [100, "Century Club", "Crown", "Movie night for four with snacks"],
  [125, "Hall of Fame", "Award", "Five free tickets"],
  [150, "Lifetime Spotlight", "Sparkles", "Movie night for five with snacks"],
  [200, "MovieTime Royalty", "Crown", "Movie night for six with snacks"],
];
export const rate = 10;
export const tiersByPoints = tiers.map(
  ([ticketsRequired, name, icon, reward]) => ({
    id: "mt-" + ticketsRequired,
    name,
    icon,
    ticketsRequired,
    pointsRequired: ticketsRequired * rate,
    description:
      "Συγκέντρωσε " + ticketsRequired * rate + " πόντους για το δώρο σου.",
    reward: { name: reward },
  }),
);
