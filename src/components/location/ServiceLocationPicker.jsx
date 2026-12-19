import React, { useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';

export function formatFullServiceAddress(loc = {}) {
  return [loc.addressLine, loc.locality, loc.city, loc.state, loc.postalCode]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .join(', ');
}

export default function ServiceLocationPicker({ value = {}, onChange }) {
  const [gpsStatus, setGpsStatus] = useState('');

  const updateField = (field, nextVal) => {
    onChange({ ...value, [field]: nextVal });
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported in this browser. Continue with manual address entry below.');
      return;
    }
    setGpsStatus('Requesting browser location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          ...value,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsStatus(`Device GPS attached (±${Math.round(pos.coords.accuracy)} m).`);
      },
      (err) => {
        setGpsStatus(
          err.code === 1
            ? 'GPS permission denied. You can continue seamlessly with your manual service address.'
            : 'GPS unavailable right now. Continue with manual address entry.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-warm-muted mb-1">
          House / Building / Street Address *
        </label>
        <input
          type="text"
          value={value.addressLine || ''}
          onChange={(e) => updateField('addressLine', e.target.value)}
          placeholder="Flat 402, Green Park Residency, Road No. 4"
          className="ss-input"
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">Area / Locality *</label>
          <input
            type="text"
            value={value.locality || ''}
            onChange={(e) => updateField('locality', e.target.value)}
            placeholder="e.g. Madhapur"
            className="ss-input"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">City *</label>
          <input
            type="text"
            value={value.city || ''}
            onChange={(e) => updateField('city', e.target.value)}
            placeholder="e.g. Hyderabad"
            className="ss-input"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">State</label>
          <input
            type="text"
            value={value.state || ''}
            onChange={(e) => updateField('state', e.target.value)}
            placeholder="e.g. Telangana"
            className="ss-input"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-warm-muted mb-1">Postal Code</label>
          <input
            type="text"
            value={value.postalCode || ''}
            onChange={(e) => updateField('postalCode', e.target.value)}
            placeholder="e.g. 500081"
            className="ss-input"
          />
        </div>
      </div>

      <div className="rounded-3xl bg-cream/70 border border-sand p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs space-y-1">
          <p className="font-semibold text-charcoal flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-terracotta-bright" />
            Optional GPS Coordinates for Exact Distance & Map Pin
          </p>
          <p className="text-warm-muted">
            {value.lat != null && value.lng != null
              ? `Saved coordinates: ${value.lat}, ${value.lng}${gpsStatus ? ` · ${gpsStatus}` : ''}`
              : gpsStatus || 'Optional. If omitted or denied, SmartServe matches professionals by your City and Locality.'}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          {value.lat != null && (
            <button
              type="button"
              onClick={() => onChange({ ...value, lat: null, lng: null })}
              className="ss-btn-cream py-2 px-3 text-xs"
            >
              Clear GPS
            </button>
          )}
          <button type="button" onClick={handleDetectGps} className="ss-btn-cream py-2 px-4 text-xs">
            <Navigation className="h-3.5 w-3.5 text-olive" />
            Detect Current Location
          </button>
        </div>
      </div>
    </div>
  );
}
