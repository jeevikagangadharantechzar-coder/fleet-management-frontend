/*
 * Phone GPS through the browser's geolocation API.
 * Works on localhost for testing; a live site needs HTTPS or the browser refuses.
 * Never throws: resolves to { lat, lng, accuracy } or null (denied, off, timed out, unsupported).
 */
export function getPosition({ timeout = 12000 } = {}) {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout, maximumAge: 30000 },
    );
  });
}

// Adds lat / lng / accuracy to a FormData (multipart requests)
export function appendGeo(form, geo) {
  if (!geo) return;
  form.append('lat', geo.lat);
  form.append('lng', geo.lng);
  if (geo.accuracy !== undefined) form.append('accuracy', geo.accuracy);
}

export const mapUrl = (g) => (g ? `https://www.openstreetmap.org/?mlat=${g.lat}&mlon=${g.lng}#map=15/${g.lat}/${g.lng}` : null);

export const NO_LOCATION_MSG = 'Location not shared. Turn on location and allow this site to use it.';
