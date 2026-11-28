import React from 'react';
import { Search, X, MapPin } from 'lucide-react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { REPORT_CATEGORIES } from '@tn-spider-tracker/shared';
import { sound } from '../../lib/sound';

/**
 * Offline gazetteer of common Indian destinations. Keeps location search working
 * without sending the user's query to a third-party geocoder.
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
  } = useTrackerStore();

  const runSearch = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return;

    sound.playClick();

    // Prefer the longest matching place name so "new delhi" beats "delhi".
    const match = Object.keys(PLACES)
      .filter((key) => query.includes(key))
      .sort((a, b) => b.length - a.length)[0];

    if (match) {
      flyToLocation(PLACES[match]);
      addLog(`MOVED TO ${match.toUpperCase()}`, 'info');
    } else {
      addLog(`FILTERING BY "${searchQuery.trim()}"`, 'info');
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col space-y-2 pointer-events-auto">
      <div className="relative flex items-center bg-[#07111F]/90 backdrop-blur-md border-2 border-[#28A9D6] p-1.5 shadow-[0_0_20px_rgba(40,169,214,0.3)]">
        <Search className="w-4 h-4 text-[#8DEBFF] ml-2 mr-2 flex-shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && runSearch()}
          placeholder="Search a city or area, or filter reports…"
          className="w-full bg-transparent text-[#E8F7FF] placeholder-[#8BA9B8] text-xs font-mono outline-none px-1"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="p-1 text-[#8BA9B8] hover:text-white mr-1"
            title="Clear"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={runSearch}
          className="bg-[#164B8C] hover:bg-[#1C55A0] text-[#8DEBFF] border border-[#28A9D6] px-2 py-1 text-[10px] font-arcade uppercase font-bold flex items-center space-x-1"
        >
          <MapPin className="w-3 h-3 text-[#FF9F43]" />
          <span>GO</span>
        </button>
      </div>

      {/* Category filters */}
      <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setCategoryFilter('ALL')}
          className={`px-2 py-1 text-[10px] font-arcade uppercase font-bold whitespace-nowrap border transition-all ${
            categoryFilter === 'ALL'
              ? 'bg-[#1C55A0] text-[#8DEBFF] border-[#8DEBFF]'
              : 'bg-[#07111F]/80 text-[#8BA9B8] border-[#1C55A0]/60 hover:border-[#28A9D6]'
          }`}
        >
          All
        </button>

        {REPORT_CATEGORIES.map((cat) => {
          const selected = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className="px-2 py-1 text-[10px] font-arcade uppercase font-bold whitespace-nowrap border flex items-center space-x-1 transition-all"
              style={{
                borderColor: selected ? cat.color : '#1C55A060',
                backgroundColor: selected ? `${cat.color}26` : 'rgba(7,17,31,0.8)',
                color: selected ? cat.color : '#8BA9B8',
              }}
            >
              <span>{cat.icon}</span>
              <span>{cat.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
