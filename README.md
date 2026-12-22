# GendaCom backend

## Setup

1. Install the dependencies with `npm install`.
2. Copy `.env.example` to `.env` and enter your own MySQL connection values.
3. Select the `gendacom` database and run the one-time migration:
   `database/migrations/20261222_agency_route_pricing_multi_route_trips.sql`
4. Start the API with `npm run dev`.

Do not commit or share `.env`. It contains local database credentials.

## Agency route and trip workflow

- Agency Admin saves reusable routes in `Routes Management`.
- Each route stores a fare for every pair of consecutive stops in `agency_route_segment_prices`.
- `Trips Management` accepts an ordered `routeIds` array and a bus, plus departure and arrival times.
- The API checks that the selected routes connect end-to-start, then creates one internal trip path and snapshots its fares in `trip_segment_prices`.
- `trip_route_segments` records which registered routes were used to compose that trip.
- Passenger search continues to use the combined trip path, so the fare for any forward boarding-to-alighting pair is the sum of the saved adjacent trip fares.

Existing trips are left in place. Their existing `trip_segment_prices` remain the prices used for those trips. Existing reusable routes created before this feature need their fares filled in through Routes Management before they can be selected for new trips.
