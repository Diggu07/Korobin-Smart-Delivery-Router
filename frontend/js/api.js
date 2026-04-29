const BASE = '/api';

async function request(method, path, body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (body) options.body = JSON.stringify(body);

  try {
    const res = await fetch(`${BASE}${path}`, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (e) {
    console.error(e);
    throw e;
  }
}

export const API = {
  // Cities
  getCities: () => request('GET', '/cities'),
  addCity: (name, lat, lng, type = 'city') => {
    console.log(`Registering ${name} as ${type}`);
    return request('POST', '/cities', { name, lat, lng, type });
  },
  deleteCity: (id) => request('DELETE', `/cities/${id}`),

  // Roads
  getRoads: () => request('GET', '/roads'),
  addRoad: (payload) => request('POST', '/roads', payload),
  deleteRoad: (id) => request('DELETE', `/roads/${id}`),

  // Drivers
  getDrivers: () => request('GET', '/drivers'),
  addDriver: (name) => request('POST', '/drivers', { name }),
  deleteDriver: (id) => request('DELETE', `/drivers/${id}`),
  resetDrivers: () => request('PUT', '/drivers/reset-loads'),

  // Deliveries
  getDeliveries: () => request('GET', '/deliveries'),
  addDelivery: (payload) => request('POST', '/deliveries', payload),
  deleteDelivery: (id) => {
    console.log(`Deleting delivery ID: ${id}`);
    return request('DELETE', `/deliveries/${id}`);
  },
  clearDeliveries: () => request('DELETE', '/deliveries/clear'),
  assignAll: () => request('POST', '/deliveries/assign'),

  // Routing
  findShortest: (source, destination) => request('POST', '/route/shortest', { source, destination }),
  planMultiStop: (depot, stops) => request('POST', '/route/multi-stop', { depot, stops })
};
