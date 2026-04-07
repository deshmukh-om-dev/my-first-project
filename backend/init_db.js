const mysql = require("mysql2");
const db = mysql.createConnection({ host: "localhost", user: "root", password: "root", database: "agrhi_db" });

db.connect(err => {
  if (err) throw err;
  console.log("Connected. Creating tables (in order to respect FK constraints)...");

  const tables = [
    // Existing tables (keep them)
    `CREATE TABLE IF NOT EXISTS FARMER_LOGIN (
      id INT PRIMARY KEY AUTO_INCREMENT,
      username VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(100) NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS CUSTOMER (
      id INT PRIMARY KEY AUTO_INCREMENT,
      username VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(100) NOT NULL,
      email VARCHAR(100),
      city VARCHAR(100)
    )`,
    // Core normalized farmer profile
    `CREATE TABLE IF NOT EXISTS FARMER (
      farmer_id   INT PRIMARY KEY AUTO_INCREMENT,
      name        VARCHAR(100) NOT NULL,
      phone       VARCHAR(15),
      village     VARCHAR(100),
      district    VARCHAR(100),
      state       VARCHAR(50),
      login_id    INT,
      FOREIGN KEY (login_id) REFERENCES FARMER_LOGIN(id)
    )`,
    `CREATE TABLE IF NOT EXISTS FARM (
      farm_id         INT PRIMARY KEY AUTO_INCREMENT,
      farmer_id       INT NOT NULL,
      area_hectares   DECIMAL(6,2),
      soil_type       VARCHAR(50),
      location_coords VARCHAR(50),
      FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id)
    )`,
    `CREATE TABLE IF NOT EXISTS CROP (
      crop_id         INT PRIMARY KEY AUTO_INCREMENT,
      crop_name       VARCHAR(100) NOT NULL,
      variety         VARCHAR(100),
      season          VARCHAR(20),
      ideal_ph_min    DECIMAL(3,1),
      ideal_ph_max    DECIMAL(3,1)
    )`,
    `CREATE TABLE IF NOT EXISTS PLANTING_RECORD (
      record_id   INT PRIMARY KEY AUTO_INCREMENT,
      farm_id     INT NOT NULL,
      crop_id     INT NOT NULL,
      sow_date    DATE,
      harvest_date DATE,
      yield_kg    DECIMAL(10,2),
      FOREIGN KEY (farm_id) REFERENCES FARM(farm_id),
      FOREIGN KEY (crop_id) REFERENCES CROP(crop_id)
    )`,
    `CREATE TABLE IF NOT EXISTS SOIL_READING (
      reading_id   INT PRIMARY KEY AUTO_INCREMENT,
      farm_id      INT NOT NULL,
      reading_date DATE NOT NULL,
      nitrogen     DECIMAL(6,2),
      phosphorus   DECIMAL(6,2),
      potassium    DECIMAL(6,2),
      ph_level     DECIMAL(4,2),
      moisture_pct DECIMAL(5,2),
      FOREIGN KEY (farm_id) REFERENCES FARM(farm_id)
    )`,
    `CREATE TABLE IF NOT EXISTS WEATHER_LOG (
      log_id        INT PRIMARY KEY AUTO_INCREMENT,
      farm_id       INT NOT NULL,
      log_date      DATE NOT NULL,
      rainfall_mm   DECIMAL(6,2),
      temp_max      DECIMAL(5,2),
      temp_min      DECIMAL(5,2),
      humidity_pct  DECIMAL(5,2),
      FOREIGN KEY (farm_id) REFERENCES FARM(farm_id)
    )`,
    `CREATE TABLE IF NOT EXISTS PEST_REPORT (
      pest_id     INT PRIMARY KEY AUTO_INCREMENT,
      farm_id     INT NOT NULL,
      crop_id     INT NOT NULL,
      report_date DATE NOT NULL,
      pest_name   VARCHAR(100),
      severity    ENUM('Low','Medium','High','Critical'),
      FOREIGN KEY (farm_id) REFERENCES FARM(farm_id),
      FOREIGN KEY (crop_id) REFERENCES CROP(crop_id)
    )`,
    `CREATE TABLE IF NOT EXISTS ADVISORY (
      advisory_id    INT PRIMARY KEY AUTO_INCREMENT,
      farmer_id      INT NOT NULL,
      farm_id        INT NOT NULL,
      issued_date    DATE NOT NULL,
      advisory_type  VARCHAR(50),
      recommendation TEXT,
      trigger_source VARCHAR(50),
      FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id),
      FOREIGN KEY (farm_id)   REFERENCES FARM(farm_id)
    )`,
    // Marketplace tables (existing)
    `CREATE TABLE IF NOT EXISTS PRODUCT (
      product_id     INT PRIMARY KEY AUTO_INCREMENT,
      farmer_id      INT NOT NULL,
      category       VARCHAR(50),
      name           VARCHAR(100),
      price          DECIMAL(10,2),
      stock_quantity INT,
      unit           VARCHAR(20)
    )`,
    `CREATE TABLE IF NOT EXISTS SERVICE_RENTAL (
      service_id     INT PRIMARY KEY AUTO_INCREMENT,
      farmer_id      INT NOT NULL,
      equipment_name VARCHAR(100),
      price_per_day  DECIMAL(10,2),
      status         VARCHAR(50) DEFAULT 'Available'
    )`,
    `CREATE TABLE IF NOT EXISTS ORDER_RECEIPT (
      order_id       INT PRIMARY KEY AUTO_INCREMENT,
      buyer_type     VARCHAR(50),
      buyer_id       INT,
      seller_id      INT,
      total_amount   DECIMAL(10,2),
      receipt_number VARCHAR(100) UNIQUE,
      order_date     DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  ];

  // Seed CROP reference data after tables created
  const SEED_CROPS = `INSERT IGNORE INTO CROP (crop_name, variety, season, ideal_ph_min, ideal_ph_max) VALUES
    ('Wheat', 'HD-2967', 'Rabi', 6.0, 7.5),
    ('Rice', 'Sona Masoori', 'Kharif', 5.5, 6.5),
    ('Maize', 'Hybrid-V40', 'Kharif', 5.8, 7.0),
    ('Tomato', 'Cherry', 'Zaid', 6.0, 6.8),
    ('Cotton', 'Bt Cotton', 'Kharif', 5.5, 6.5),
    ('Soybean', 'JS-335', 'Kharif', 6.0, 7.0)`;

  let executed = 0;
  tables.forEach(sql => {
    db.query(sql, (error) => {
      if (error) console.error("Error creating table:", error.message);
      else console.log("✅ Table created/verified");
      executed++;
      if (executed === tables.length) {
        db.query(SEED_CROPS, (err) => {
          if (err) console.error("Seed error:", err.message);
          else console.log("✅ Crop seed data inserted");
          console.log("✅ Database fully initialized.");
          db.end();
        });
      }
    });
  });
});
