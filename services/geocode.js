const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

async function geocode(address) {
  if (!address) {
    return { lat: 0, lng: 0 };
  }

  const encodedAddress = encodeURIComponent('대한민국 ' + address);
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&region=kr&key=${GOOGLE_MAPS_API_KEY}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return { lat: location.lat, lng: location.lng };
    }
  } catch (error) {
    console.error('Geocoding error:', error);
  }

  return { lat: 0, lng: 0 };
}

module.exports = { geocode };
