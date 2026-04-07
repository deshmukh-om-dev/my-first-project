const mysql = require("mysql2");
const db = mysql.createConnection({ host: "localhost", user: "root", password: "root", database: "agrhi_db" });

db.connect(err => {
  if (err) throw err;
  console.log("Seeding Demo Data for 'Ravi Kumar'...");

  const queries = [
    // Ensure the login exists
    "INSERT IGNORE INTO FARMER_LOGIN (id, username, password) VALUES (1, 'Ravi Kumar', 'Admin@123')",
    // Link to farmer profile
    "INSERT IGNORE INTO FARMER (farmer_id, name, login_id, village, district, state) VALUES (1, 'Ravi Kumar', 1, 'Kolar', 'Bhopal', 'MP')",
    // Create a farm
    "INSERT IGNORE INTO FARM (farm_id, farmer_id, area_hectares, soil_type, location_coords) VALUES (1, 1, 2.5, 'Loamy', '23.25,77.41')",
  ];

  let done = 0;
  queries.forEach(q => {
    db.query(q, (err) => {
      if(err) console.error("Err:", err.message);
      done++;
      if(done === queries.length) {
        console.log("✅ Demo Farmer & Farm Seeded!");
        db.end();
      }
    });
  });
});
