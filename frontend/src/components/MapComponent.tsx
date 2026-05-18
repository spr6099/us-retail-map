import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Map, AdvancedMarker, InfoWindow, useMap } from '@vis.gl/react-google-maps';
import { useDebounce } from 'use-debounce';

interface MarkerFeature {
  type: string;
  properties: {
    cluster?: boolean;
    state?: string;
    point_count?: number;
    point_count_abbreviated?: string;
    id?: string;
    brand_initial?: string;
    status?: string;
    city?: string;
  };
  geometry: {
    type: string;
    coordinates: [number, number]; // [lng, lat]
  };
}

interface MapComponentProps {
  filterState?: string;
  filterBrand?: string;
  filterStatus?: string;
}

export default function MapComponent({ filterState, filterBrand, filterStatus }: MapComponentProps) {
  const map = useMap();
  const [zoom, setZoom] = useState(4);
  const [bounds, setBounds] = useState<string | null>(null);
  const [debouncedBounds] = useDebounce(bounds, 300);
  const [debouncedZoom] = useDebounce(zoom, 300);
  
  const [markers, setMarkers] = useState<MarkerFeature[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState<MarkerFeature | null>(null);

  const handleCameraChange = useCallback((ev: any) => {
    setZoom(ev.detail.zoom);
    const mapBounds = ev.detail.bounds;
    if (mapBounds) {
      const W = mapBounds.west;
      const S = mapBounds.south;
      const E = mapBounds.east;
      const N = mapBounds.north;
      setBounds(`${W},${S},${E},${N}`);
    }
  }, []);

  const cache = useRef(new globalThis.Map());

  // Clear cache if filters change
  useEffect(() => {
    cache.current.clear();
    // Reset markers when filters change to show loading state or immediately fetch
    setMarkers([]); 
  }, [filterState, filterBrand, filterStatus]);

  useEffect(() => {
    if (!debouncedBounds || !debouncedZoom) return;

    // Create a cache key using rounded coordinates to 1 decimal place (~11km precision)
    const [w, s, e, n] = debouncedBounds.split(',').map(Number);
    const round = (num: number) => Math.round(num * 10) / 10;
    const roundedBounds = `${round(w)},${round(s)},${round(e)},${round(n)}`;
    const cacheKey = `${roundedBounds}-${Math.floor(debouncedZoom)}-${filterState}-${filterBrand}-${filterStatus}`;

    if (cache.current.has(cacheKey)) {
      setMarkers(cache.current.get(cacheKey));
      return;
    }

    const fetchMarkers = async () => {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams({
          bbox: debouncedBounds,
          zoom: Math.floor(debouncedZoom).toString()
        });
        if (filterState) queryParams.append('state', filterState);
        if (filterBrand) queryParams.append('brand', filterBrand);
        if (filterStatus) queryParams.append('status', filterStatus);

        const res = await fetch(`http://localhost:5000/api/markers?${queryParams.toString()}`);
        const data = await res.json();
        
        cache.current.set(cacheKey, data);
        setMarkers(data);
      } catch (err) {
        console.error("Failed to fetch markers", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMarkers();
  }, [debouncedBounds, debouncedZoom, filterState, filterBrand, filterStatus]);

  const handleMarkerClick = (marker: MarkerFeature) => {
    if (marker.properties.cluster) {
      // Zoom into cluster
      if (map) {
        const [lng, lat] = marker.geometry.coordinates;
        map.panTo({ lat, lng });
        map.setZoom((map.getZoom() || 4) + 2);
      }
    } else {
      setSelectedMarker(marker);
    }
  };

  return (
    <div className="w-full h-full relative">
      {loading && (
        <div className="absolute top-4 right-4 bg-white text-black px-4 py-2 rounded-full shadow-lg z-[1000] text-sm font-semibold flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          Fetching Data...
        </div>
      )}
      <Map
        defaultZoom={4}
        defaultCenter={{ lat: 39.8283, lng: -98.5795 }} // Center of US
        mapId="DEMO_MAP_ID"
        onCameraChanged={handleCameraChange}
        disableDefaultUI={true}
        zoomControl={true}
      >
        {markers.map((marker, i) => {
          const [lng, lat] = marker.geometry.coordinates;
          const { cluster, point_count_abbreviated, state, brand_initial } = marker.properties;

          // Tier 1 & 2: Clusters or State Counts
          if (cluster || state) {
            const size = cluster ? Math.min(60, 30 + (marker.properties.point_count || 0) / 100) : 50;
            return (
              <AdvancedMarker
                key={`cluster-${i}`}
                position={{ lat, lng }}
                onClick={() => handleMarkerClick(marker)}
                zIndex={2}
              >
                <div 
                  className={`flex items-center justify-center rounded-full text-white font-bold shadow-xl border-2 cursor-pointer transition-transform hover:scale-110
                    ${state ? 'bg-indigo-600 border-indigo-300' : 'bg-emerald-500 border-emerald-200'}`}
                  style={{ width: `${size}px`, height: `${size}px` }}
                >
                  <div className="flex flex-col items-center leading-none">
                    {state && <span className="text-[10px] uppercase opacity-80">{state}</span>}
                    <span className="text-sm">{point_count_abbreviated}</span>
                  </div>
                </div>
              </AdvancedMarker>
            );
          }

          // Tier 3: Individual Store marker
          return (
            <AdvancedMarker
              key={`marker-${marker.properties.id}`}
              position={{ lat, lng }}
              onClick={() => handleMarkerClick(marker)}
            >
              <div className="bg-white border-2 border-gray-800 rounded-full w-8 h-8 flex items-center justify-center shadow-lg overflow-hidden hover:scale-110 transition-transform cursor-pointer">
                <img 
                  src={`https://placehold.co/60x60/EEE/31343C/png?text=${brand_initial}`} 
                  alt={brand_initial} 
                  className="w-full h-full object-cover" 
                />
              </div>
            </AdvancedMarker>
          );
        })}

        {selectedMarker && !selectedMarker.properties.cluster && !selectedMarker.properties.state && (
          <InfoWindow
            position={{ 
              lat: selectedMarker.geometry.coordinates[1], 
              lng: selectedMarker.geometry.coordinates[0] 
            }}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="p-2 min-w-[150px]">
              <h3 className="font-bold text-lg mb-1">Brand: {selectedMarker.properties.brand_initial}</h3>
              <p className="text-sm text-gray-600 mb-1">City: {selectedMarker.properties.city}</p>
              <p className="text-sm text-gray-600 mb-2">State: {selectedMarker.properties.state}</p>
              <span className={`px-2 py-1 text-xs font-semibold rounded-full
                ${selectedMarker.properties.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {selectedMarker.properties.status}
              </span>
            </div>
          </InfoWindow>
        )}
      </Map>
    </div>
  );
}
