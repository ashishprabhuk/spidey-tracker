import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { REPORT_CATEGORIES } from '@tn-spider-tracker/shared';
import { sound } from '../../lib/sound';
import { PIXEL } from '../../lib/pixelArt';
import { PixelGlyph } from '../pixel';

/**
 * Offline gazetteer of common Indian destinations, so location search never
 * sends the user's query to a third-party geocoder.
 */
const PLACES: Record<string, { lat: number; lng: number }> = {
  chennai: { lat: 13.0827, lng: 80.2707 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.209 },
  'new delhi': { lat: 28.6139, lng: 77.209 },
  gurgaon: { lat: 28.4595, lng: 77.0266 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  noida: { lat: 28.5355, lng: 77.391 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  pune: { lat: 18.5204, lng: 73.8567 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  surat: { lat: 21.1702, lng: 72.8311 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  indore: { lat: 22.7196, lng: 75.8577 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  patna: { lat: 25.5941, lng: 85.1376 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  trichy: { lat: 10.7905, lng: 78.7047 },
  tiruchirappalli: { lat: 10.7905, lng: 78.7047 },
  salem: { lat: 11.6643, lng: 78.146 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  thiruvananthapuram: { lat: 8.5241, lng: 76.9366 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  goa: { lat: 15.2993, lng: 74.124 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  guwahati: { lat: 26.1445, lng: 91.7362 },
  'anna nagar': { lat: 13.0878, lng: 80.2103 },
  't nagar': { lat: 13.0418, lng: 80.2341 },
  't. nagar': { lat: 13.0418, lng: 80.2341 },
  velachery: { lat: 12.9815, lng: 80.2209 },
  guindy: { lat: 13.0067, lng: 80.202 },
  egmore: { lat: 13.0732, lng: 80.2609 },
  andheri: { lat: 19.1197, lng: 72.8468 },
  bandra: { lat: 19.0596, lng: 72.8295 },
  thane: { lat: 19.2183, lng: 72.9781 },
  koramangala: { lat: 12.9352, lng: 77.6245 },
  whitefield: { lat: 12.9698, lng: 77.75 },
  'hsr layout': { lat: 12.9121, lng: 77.6446 },
  gachibowli: { lat: 17.4401, lng: 78.3489 },
};

export const SearchBar: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    addLog,
    flyToLocation,
    showBanner,
  } = useTrackerStore();

  const runSearch = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return;

    sound.playClick();

    // Longest match wins so "new delhi" beats "delhi".
    const match = Object.keys(PLACES)
      .filter((key) => query.includes(key))
      .sort((a, b) => b.length - a.length)[0];

    if (match) {
      flyToLocation(PLACES[match]);
      addLog(`MOVED TO ${match.toUpperCase()}`, 'info');
      return;
    }

    // This box only moves the map. It used to double as a report filter,
    // which meant searching for a city emptied the map of every report.
    showBanner(
      `Could not find "${searchQuery.trim()}". Pan the map there, or use FILTER to narrow the reports.`,
      'orange'
    );
  };

  return (
    <div className="w-full max-w-xl flex flex-col gap-1.5 pointer-events-auto">
      {/* Search field */}
      <div
        className="flex items-center gap-1 p-1"
        style={{ background: PIXEL.void, boxShadow: `0 0 0 4px ${PIXEL.ink}` }}
      >
        <label htmlFor="place-search" className="px-sr-only">
          Search a city or area
        </label>
        <input
          id="place-search"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && runSearch()}
          placeholder="SEARCH A CITY OR AREA"
          className="w-full bg-transparent font-pixel text-[9px] outline-none px-2 py-2 placeholder:opacity-50"
          style={{ color: PIXEL.ice }}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="px-btn px-tap px-btn-ghost font-pixel text-[11px] p-0 flex-shrink-0"
          >
            <span aria-hidden="true">X</span>
          </button>
        )}
        <button
          type="button"
          onClick={runSearch}
          aria-label="Go to this place"
          className="px-btn px-tap px-btn-orange font-pixel text-[10px] p-0 flex-shrink-0"
        >
          GO
        </button>
      </div>

      {/* Category filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          aria-pressed={categoryFilter === 'ALL'}
          className={`px-btn px-tap font-pixel text-[9px] px-3 whitespace-nowrap flex-shrink-0 ${
            categoryFilter === 'ALL' ? 'px-btn-cream' : 'px-btn-ghost'
          }`}
        >
          ALL
        </button>

        {REPORT_CATEGORIES.map((cat) => {
          const selected = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              aria-pressed={selected}
              title={cat.label}
              className="px-btn px-tap font-pixel text-[9px] px-3 whitespace-nowrap gap-1.5 flex-shrink-0"
              style={{
                background: selected ? cat.color : '#143067',
                color: selected ? PIXEL.ink : PIXEL.ice,
              }}
            >
              <PixelGlyph
                categoryId={cat.id}
                color={selected ? PIXEL.ink : cat.color}
                size={12}
              />
              {cat.shortLabel.toUpperCase()}
            </button>
          );
        })}
      </div>
    </div>
  );
};
