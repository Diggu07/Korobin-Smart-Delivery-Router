const db = require('../db/database');
db.prepare("UPDATE cities SET type = 'locality' WHERE name = 'Sodala'").run();
const add = (f, t, k, h, c) => {
  db.prepare('INSERT INTO roads (from_city, to_city, distance_km, travel_time_hrs, fuel_cost_inr) VALUES (?, ?, ?, ?, ?)').run(f, t, k, h, c);
};
add('Sodala', 'Jaipur', 5, 0.2, 15);
add('Jaipur', 'Sodala', 5, 0.2, 15);
console.log("Migration complete");
