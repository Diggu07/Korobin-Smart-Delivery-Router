const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

async function getRealWorldMetrics(fromLat, fromLng, toLat, toLng) {
  const url = `http://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=false`;
  
  try {
    const res = await fetch(url);
    const data = await res.json();
    
    if (data.code !== 'Ok') throw new Error('OSRM Route Failed');
    
    const route = data.routes[0];
    return {
      distance_km: (route.distance / 1000).toFixed(1),
      travel_time_hrs: (route.duration / 3600).toFixed(1)
    };
  } catch (e) {
    console.error("OSRM Error:", e);
    return null;
  }
}

module.exports = { getRealWorldMetrics };
