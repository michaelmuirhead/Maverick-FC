// Real club shell data for the two-tier slice, frozen at the end of the
// real-world 2025/26 season (GDD Section 6.5's snapshot decision).
//
// Sources (hand-checked, per SEED_PLAN.md step 1):
//   - 2025/26 EFL League Two final table: Bromley, MK Dons, Cambridge United
//     promoted + Notts County (playoff); Harrogate Town & Barrow relegated.
//   - 2025/26 League One relegated Exeter City, Northampton Town, Port Vale,
//     Rotherham United into League Two.
//   - 2025/26 National League: York City (champions) & Rochdale (playoff)
//     promoted; Brackley Town, Morecambe, Braintree Town, Truro City relegated;
//     AFC Fylde, Kidderminster Harriers (North) and Worthing, Hornchurch
//     (South) promoted in.
//
// The real 2026/27 National League has 24 clubs. Maverick FC takes the 24th
// slot in this game world (GDD Section 6.1a), so one real club had to sit
// out: Hornchurch (the South playoff winner) — swap this choice if you'd
// rather drop someone else.
//
// `baseStrength` is a hand-set -2..+3 offset reflecting rough relative squad
// quality within the tier (recently relegated clubs stronger, playoff-
// promoted minnows weaker). It biases player generation only — everything
// else comes from the sim.

export interface ClubDef {
  name: string;
  city: string;
  stadiumName: string;
  stadiumCap: number;
  primary: string; // kit primary hex
  secondary: string; // kit secondary hex
  baseStrength: number;
}

export const NATIONAL_LEAGUE_CLUBS: ClubDef[] = [
  { name: "AFC Fylde", city: "Wesham", stadiumName: "Mill Farm", stadiumCap: 6000, primary: "#ffffff", secondary: "#00305e", baseStrength: -1 },
  { name: "Aldershot Town", city: "Aldershot", stadiumName: "The Recreation Ground", stadiumCap: 7100, primary: "#d21034", secondary: "#00285e", baseStrength: 0 },
  { name: "Altrincham", city: "Altrincham", stadiumName: "Moss Lane", stadiumCap: 7700, primary: "#d21034", secondary: "#ffffff", baseStrength: 0 },
  { name: "Barrow", city: "Barrow-in-Furness", stadiumName: "Holker Street", stadiumCap: 6500, primary: "#0053a0", secondary: "#ffffff", baseStrength: 2 },
  { name: "Boreham Wood", city: "Borehamwood", stadiumName: "Meadow Park", stadiumCap: 4502, primary: "#ffffff", secondary: "#000000", baseStrength: 2 },
  { name: "Boston United", city: "Boston", stadiumName: "Boston Community Stadium", stadiumCap: 5061, primary: "#ffb612", secondary: "#000000", baseStrength: 0 },
  { name: "Carlisle United", city: "Carlisle", stadiumName: "Brunton Park", stadiumCap: 17949, primary: "#0053a0", secondary: "#ffffff", baseStrength: 3 },
  { name: "Eastleigh", city: "Eastleigh", stadiumName: "Ten Acres", stadiumCap: 5250, primary: "#0053a0", secondary: "#ffffff", baseStrength: -1 },
  { name: "FC Halifax Town", city: "Halifax", stadiumName: "The Shay", stadiumCap: 10400, primary: "#0053a0", secondary: "#ffffff", baseStrength: 1 },
  { name: "Forest Green Rovers", city: "Nailsworth", stadiumName: "The New Lawn", stadiumCap: 5147, primary: "#7ac143", secondary: "#000000", baseStrength: 2 },
  { name: "Gateshead", city: "Gateshead", stadiumName: "Gateshead International Stadium", stadiumCap: 11800, primary: "#ffffff", secondary: "#000000", baseStrength: -1 },
  { name: "Harrogate Town", city: "Harrogate", stadiumName: "Wetherby Road", stadiumCap: 5000, primary: "#ffb612", secondary: "#000000", baseStrength: 2 },
  { name: "Hartlepool United", city: "Hartlepool", stadiumName: "Victoria Park", stadiumCap: 7856, primary: "#0053a0", secondary: "#ffffff", baseStrength: 1 },
  { name: "Kidderminster Harriers", city: "Kidderminster", stadiumName: "Aggborough", stadiumCap: 6444, primary: "#d21034", secondary: "#ffffff", baseStrength: -2 },
  { name: "Scunthorpe United", city: "Scunthorpe", stadiumName: "Glanford Park", stadiumCap: 9088, primary: "#7c2c3b", secondary: "#00b5e2", baseStrength: 2 },
  { name: "Solihull Moors", city: "Solihull", stadiumName: "Damson Park", stadiumCap: 5500, primary: "#ffb612", secondary: "#0053a0", baseStrength: 0 },
  { name: "Southend United", city: "Southend-on-Sea", stadiumName: "Roots Hall", stadiumCap: 12392, primary: "#00285e", secondary: "#ffffff", baseStrength: 2 },
  { name: "Sutton United", city: "London (Sutton)", stadiumName: "Gander Green Lane", stadiumCap: 5013, primary: "#ffb612", secondary: "#7c2c3b", baseStrength: -1 },
  { name: "Tamworth", city: "Tamworth", stadiumName: "The Lamb Ground", stadiumCap: 4565, primary: "#d21034", secondary: "#ffffff", baseStrength: -1 },
  { name: "Wealdstone", city: "London (Ruislip)", stadiumName: "Grosvenor Vale", stadiumCap: 4085, primary: "#0053a0", secondary: "#ffffff", baseStrength: -2 },
  { name: "Woking", city: "Woking", stadiumName: "Kingfield Stadium", stadiumCap: 6036, primary: "#d21034", secondary: "#ffffff", baseStrength: 0 },
  { name: "Worthing", city: "Worthing", stadiumName: "Woodside Road", stadiumCap: 4000, primary: "#d21034", secondary: "#ffffff", baseStrength: -2 },
  { name: "Yeovil Town", city: "Yeovil", stadiumName: "Huish Park", stadiumCap: 9566, primary: "#00885e", secondary: "#ffffff", baseStrength: 0 },
];

export const LEAGUE_TWO_CLUBS: ClubDef[] = [
  { name: "Accrington Stanley", city: "Accrington", stadiumName: "Crown Ground", stadiumCap: 5450, primary: "#d21034", secondary: "#ffffff", baseStrength: -1 },
  { name: "Barnet", city: "London (Canons Park)", stadiumName: "The Hive", stadiumCap: 6500, primary: "#ff8c00", secondary: "#000000", baseStrength: 1 },
  { name: "Bristol Rovers", city: "Bristol", stadiumName: "Memorial Stadium", stadiumCap: 12500, primary: "#0053a0", secondary: "#ffffff", baseStrength: 0 },
  { name: "Cheltenham Town", city: "Cheltenham", stadiumName: "Whaddon Road", stadiumCap: 7066, primary: "#d21034", secondary: "#ffffff", baseStrength: -1 },
  { name: "Chesterfield", city: "Chesterfield", stadiumName: "SMH Group Stadium", stadiumCap: 10504, primary: "#0053a0", secondary: "#ffffff", baseStrength: 1 },
  { name: "Colchester United", city: "Colchester", stadiumName: "Colchester Community Stadium", stadiumCap: 10105, primary: "#0053a0", secondary: "#ffffff", baseStrength: 0 },
  { name: "Crawley Town", city: "Crawley", stadiumName: "Broadfield Stadium", stadiumCap: 5996, primary: "#d21034", secondary: "#ffffff", baseStrength: -2 },
  { name: "Crewe Alexandra", city: "Crewe", stadiumName: "Gresty Road", stadiumCap: 10153, primary: "#d21034", secondary: "#ffffff", baseStrength: 0 },
  { name: "Exeter City", city: "Exeter", stadiumName: "St James Park", stadiumCap: 8720, primary: "#d21034", secondary: "#ffffff", baseStrength: 2 },
  { name: "Fleetwood Town", city: "Fleetwood", stadiumName: "Highbury Stadium", stadiumCap: 5327, primary: "#d21034", secondary: "#ffffff", baseStrength: 0 },
  { name: "Gillingham", city: "Gillingham", stadiumName: "Priestfield Stadium", stadiumCap: 11582, primary: "#0053a0", secondary: "#ffffff", baseStrength: -1 },
  { name: "Grimsby Town", city: "Cleethorpes", stadiumName: "Blundell Park", stadiumCap: 9052, primary: "#000000", secondary: "#ffffff", baseStrength: 1 },
  { name: "Newport County", city: "Newport", stadiumName: "Rodney Parade", stadiumCap: 7850, primary: "#ffb612", secondary: "#000000", baseStrength: -1 },
  { name: "Northampton Town", city: "Northampton", stadiumName: "Sixfields", stadiumCap: 8203, primary: "#7c2c3b", secondary: "#ffffff", baseStrength: 2 },
  { name: "Oldham Athletic", city: "Oldham", stadiumName: "Boundary Park", stadiumCap: 13513, primary: "#0053a0", secondary: "#ffffff", baseStrength: 1 },
  { name: "Port Vale", city: "Stoke-on-Trent", stadiumName: "Vale Park", stadiumCap: 15695, primary: "#ffffff", secondary: "#000000", baseStrength: 2 },
  { name: "Rochdale", city: "Rochdale", stadiumName: "Spotland", stadiumCap: 10249, primary: "#0053a0", secondary: "#000000", baseStrength: 0 },
  { name: "Rotherham United", city: "Rotherham", stadiumName: "New York Stadium", stadiumCap: 12021, primary: "#d21034", secondary: "#ffffff", baseStrength: 3 },
  { name: "Salford City", city: "Salford", stadiumName: "Moor Lane", stadiumCap: 5108, primary: "#d21034", secondary: "#000000", baseStrength: 2 },
  { name: "Shrewsbury Town", city: "Shrewsbury", stadiumName: "New Meadow", stadiumCap: 9875, primary: "#0053a0", secondary: "#ffb612", baseStrength: -1 },
  { name: "Swindon Town", city: "Swindon", stadiumName: "County Ground", stadiumCap: 15728, primary: "#d21034", secondary: "#ffffff", baseStrength: 1 },
  { name: "Tranmere Rovers", city: "Birkenhead", stadiumName: "Prenton Park", stadiumCap: 16789, primary: "#ffffff", secondary: "#0053a0", baseStrength: -1 },
  { name: "Walsall", city: "Walsall", stadiumName: "Bescot Stadium", stadiumCap: 11300, primary: "#d21034", secondary: "#ffffff", baseStrength: 0 },
  { name: "York City", city: "York", stadiumName: "York Community Stadium", stadiumCap: 8500, primary: "#d21034", secondary: "#00285e", baseStrength: 1 },
];

export const MAVERICK_FC: Omit<ClubDef, "baseStrength"> = {
  name: "Maverick FC",
  city: "Your City",
  stadiumName: "The Foundry",
  stadiumCap: 2400,
  primary: "#e0b24b", // gold
  secondary: "#101418", // near-black
};
