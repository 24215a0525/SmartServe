import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Radio } from 'lucide-react';
import { DEFAULT_MAP_CENTER } from '../../lib/supabase';
import { haversineDistanceKm } from '../../lib/recommendation';
import { formatRelativeTime } from '../../lib/formatters';

function createPinIcon(label, bgColor) {
  return L.divIcon({
    className: 'ss-leaflet-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:${bgColor};color:#FAF7F0;border:3px solid #FAF7F0;box-shadow:0 6px 16px rgba(0,0,0,0.22);font-size:16px;">${label}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

export default function LiveGpsMap({
  customerLat,
  customerLng,
  customerLabel = 'Service Address',
  proLocation = null,
  proName = 'Assigned Professional',
  heightClass = 'h-[340px] sm:h-[400px]',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef([]);

  const hasCustomerCoords = Number.isFinite(Number(customerLat)) && Number.isFinite(Number(customerLng));
  const hasProCoords =
    proLocation &&
    proLocation.is_sharing &&
    Number.isFinite(Number(proLocation.latitude)) &&
    Number.isFinite(Number(proLocation.longitude));

  const distanceKm =
    hasCustomerCoords && hasProCoords
      ? haversineDistanceKm(
          Number(customerLat),
          Number(customerLng),
          Number(proLocation.latitude),
          Number(proLocation.longitude)
        )
      : null;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const initialLat = hasCustomerCoords ? Number(customerLat) : DEFAULT_MAP_CENTER.lat;
    const initialLng = hasCustomerCoords ? Number(customerLng) : DEFAULT_MAP_CENTER.lng;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'ss-map-tiles',
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    layersRef.current.forEach((layer) => map.removeLayer(layer));
    layersRef.current = [];

    const bounds = [];

    if (hasCustomerCoords) {
      const custPos = [Number(customerLat), Number(customerLng)];
      const custMarker = L.marker(custPos, { icon: createPinIcon('🏠', '#E06E43') })
        .addTo(map)
        .bindPopup(`<b>Destination</b><br/>${customerLabel}`);
      layersRef.current.push(custMarker);
      bounds.push(custPos);
    }

    if (hasProCoords) {
      const proPos = [Number(proLocation.latitude), Number(proLocation.longitude)];
      const proMarker = L.marker(proPos, { icon: createPinIcon('🧰', '#39483C') })
        .addTo(map)
        .bindPopup(`<b>${proName}</b><br/>Live GPS shared ${formatRelativeTime(proLocation.updated_at)}`);
      layersRef.current.push(proMarker);
      bounds.push(proPos);

      if (hasCustomerCoords) {
        const custPos = [Number(customerLat), Number(customerLng)];
        const line = L.polyline([proPos, custPos], {
          color: '#39483C',
          weight: 4,
          dashArray: '8 8',
          opacity: 0.85,
        }).addTo(map);
        layersRef.current.push(line);
      }
    }

    if (bounds.length === 2) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    }
  }, [customerLat, customerLng, customerLabel, proLocation, proName, hasCustomerCoords, hasProCoords]);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl border border-sand shadow-warm-sm">
        <div ref={containerRef} className={`w-full ${heightClass} z-10`} />

        {/* Live GPS Status Pill */}
        <div className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-2">
          {hasProCoords ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-ivory/95 border border-sand px-3.5 py-1.5 text-xs font-semibold text-olive shadow-warm-sm">
              <Radio className="h-3.5 w-3.5 text-terracotta-bright animate-pulse" />
              Live GPS Active · Updated {formatRelativeTime(proLocation.updated_at)}
              {distanceKm !== null && <span className="text-charcoal">· {distanceKm.toFixed(1)} km away</span>}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full bg-ivory/95 border border-sand px-3.5 py-1.5 text-xs font-semibold text-warm-muted shadow-warm-sm">
              <Navigation className="h-3.5 w-3.5 text-terracotta" />
              GPS sharing is currently off or awaiting professional permission
            </div>
          )}
        </div>
      </div>

      {!hasCustomerCoords && (
        <p className="flex items-center gap-2 text-xs text-warm-muted">
          <MapPin className="h-3.5 w-3.5 text-terracotta" />
          Customer GPS coordinates were not attached to this booking; showing default regional map framing.
        </p>
      )}
    </div>
  );
}
