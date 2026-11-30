import { useState } from 'react';
import { AlertCircle, CheckCircle2, LocateFixed, MapPin } from 'lucide-react';

export interface LocationValue {
  city: string;
  locality: string;
  address: string;
  landmark: string;
  latitude: number | null;
  longitude: number | null;
  confirmed: boolean;
}

const PRESET_CITIES = ['Pune', 'Mumbai', 'Bengaluru', 'Delhi', 'Nagpur', 'Nashik', 'Hyderabad'];

export function LocationPicker({
  value,
  onChange,
}: {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
}) {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const handleUseCurrentLocation = () => {
    setGeoError(null);
    setGeoMessage(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable. Please enter your address manually.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        onChange({
          ...value,
          latitude: lat,
          longitude: lng,
          confirmed: Boolean(value.city && value.locality && value.address),
        });
        setGeoMessage(
          `GPS coordinates captured (${lat}, ${lng}). Please verify city, locality, and street address below.`
        );
        setLocating(false);
      },
      (err) => {
        const msg =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was declined. Please enter your city, locality, and address manually.'
            : 'Could not determine your GPS coordinates. Please enter the location manually.';
        setGeoError(msg);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const updateField = (field: keyof LocationValue, fieldVal: string | boolean) => {
    const next = { ...value, [field]: fieldVal };
    if (field !== 'confirmed') {
      next.confirmed = false;
    }
    onChange(next);
  };

  const canConfirm =
    value.city.trim().length >= 2 &&
    value.locality.trim().length >= 2 &&
    value.address.trim().length >= 3;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <MapPin className="h-4 w-4 text-[#315EFB]" />
          <span>
            {value.latitude != null && value.longitude != null
              ? `Coordinates attached: ${value.latitude}, ${value.longitude}`
              : 'Optional: Capture device coordinates or enter address manually'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#101B35] hover:bg-slate-50 disabled:opacity-60"
        >
          <LocateFixed className="h-3.5 w-3.5 text-[#315EFB]" />
          {locating ? 'Requesting GPS...' : 'Use Current Location'}
        </button>
      </div>

      {geoMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{geoMessage}</span>
        </div>
      )}

      {geoError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{geoError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="loc-city"
            className="mb-1 block text-xs font-semibold text-[#101B35]"
          >
            City *
          </label>
          <input
            id="loc-city"
            list="awaaz-cities"
            value={value.city}
            onChange={(e) => updateField('city', e.target.value)}
            placeholder="e.g., Pune"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#101B35] focus:border-[#315EFB] focus:outline-none"
          />
          <datalist id="awaaz-cities">
            {PRESET_CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor="loc-locality"
            className="mb-1 block text-xs font-semibold text-[#101B35]"
          >
            Locality / Ward *
          </label>
          <input
            id="loc-locality"
            value={value.locality}
            onChange={(e) => updateField('locality', e.target.value)}
            placeholder="e.g., Kothrud"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#101B35] focus:border-[#315EFB] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="loc-address"
            className="mb-1 block text-xs font-semibold text-[#101B35]"
          >
            Street Address / Society / Area *
          </label>
          <input
            id="loc-address"
            value={value.address}
            onChange={(e) => updateField('address', e.target.value)}
            placeholder="e.g., Gate 2, Gulmohar Residency, Paud Road"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#101B35] focus:border-[#315EFB] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="loc-landmark"
            className="mb-1 block text-xs font-semibold text-[#101B35]"
          >
            Nearby Landmark (Optional)
          </label>
          <input
            id="loc-landmark"
            value={value.landmark}
            onChange={(e) => updateField('landmark', e.target.value)}
            placeholder="e.g., Opposite City Pride Theatre"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#101B35] focus:border-[#315EFB] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-slate-500">
          {value.confirmed
            ? 'Location confirmed for complaint filing.'
            : 'Confirm your location details to proceed cleanly.'}
        </span>
        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => updateField('confirmed', true)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            value.confirmed
              ? 'bg-emerald-600 text-white'
              : 'bg-[#101B35] text-white hover:bg-[#1a294d] disabled:cursor-not-allowed disabled:opacity-40'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {value.confirmed ? 'Location Confirmed' : 'Confirm Location'}
        </button>
      </div>
    </div>
  );
}
