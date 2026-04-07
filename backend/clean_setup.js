const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "root",
  multipleStatements: true
});

const setupStatements = [
  "DROP DATABASE IF EXISTS agrhi_db",
  "CREATE DATABASE agrhi_db",
  "USE agrhi_db",
  // 1. FARMER_LOGIN first (referenced by FARMER)
  "CREATE TABLE FARMER_LOGIN (id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL, password VARCHAR(100) NOT NULL)",
  // 2. CUSTOMER
  "CREATE TABLE CUSTOMER (customer_id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL, password VARCHAR(100) NOT NULL, email VARCHAR(100), city VARCHAR(50))",
  // 3. FARMER
  "CREATE TABLE FARMER (farmer_id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(100) NOT NULL, phone VARCHAR(15), village VARCHAR(100), district VARCHAR(100), state VARCHAR(50), login_id INT, FOREIGN KEY (login_id) REFERENCES FARMER_LOGIN(id))",
  // 4. FARM
  "CREATE TABLE FARM (farm_id INT PRIMARY KEY AUTO_INCREMENT, farmer_id INT NOT NULL, area_hectares DECIMAL(6,2), soil_type VARCHAR(50), location_coords VARCHAR(50), FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id))",
  // 5. CROP
  "CREATE TABLE CROP (crop_id INT PRIMARY KEY AUTO_INCREMENT, crop_name VARCHAR(100) NOT NULL, variety VARCHAR(100), season VARCHAR(20), ideal_ph_min DECIMAL(3,1), ideal_ph_max DECIMAL(3,1))",
  // 6. PLANTING_RECORD
  "CREATE TABLE PLANTING_RECORD (record_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, crop_id INT NOT NULL, sow_date DATE, harvest_date DATE, yield_kg DECIMAL(10,2), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id), FOREIGN KEY (crop_id) REFERENCES CROP(crop_id))",
  // 7. SOIL_READING
  "CREATE TABLE SOIL_READING (reading_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, reading_date DATE NOT NULL, nitrogen DECIMAL(6,2), phosphorus DECIMAL(6,2), potassium DECIMAL(6,2), ph_level DECIMAL(4,2), moisture_pct DECIMAL(5,2), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id))",
  // 8. WEATHER_LOG
  "CREATE TABLE WEATHER_LOG (log_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, log_date DATE NOT NULL, rainfall_mm DECIMAL(6,2), temp_max DECIMAL(5,2), temp_min DECIMAL(5,2), humidity_pct DECIMAL(5,2), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id))",
  // 9. PEST_REPORT
  "CREATE TABLE PEST_REPORT (pest_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, crop_id INT NOT NULL, report_date DATE NOT NULL, pest_name VARCHAR(100), severity ENUM('Low','Medium','High','Critical'), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id), FOREIGN KEY (crop_id) REFERENCES CROP(crop_id))",
  // 10. ADVISORY
  "CREATE TABLE ADVISORY (advisory_id INT PRIMARY KEY AUTO_INCREMENT, farmer_id INT NOT NULL, farm_id INT NOT NULL, issued_date DATE NOT NULL, advisory_type VARCHAR(50), recommendation TEXT, trigger_source VARCHAR(50), FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id))",
  // 11. ORDER_RECEIPT
  "CREATE TABLE ORDER_RECEIPT (id INT PRIMARY KEY AUTO_INCREMENT, buyer_type VARCHAR(50), buyer_id INT, seller_id INT, total_amount DECIMAL(10,2), receipt_number VARCHAR(20) UNIQUE, order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, status VARCHAR(50) DEFAULT 'Processing')",
  // 12. ORDER_ITEM
  "CREATE TABLE ORDER_ITEM (order_item_id INT PRIMARY KEY AUTO_INCREMENT, order_id INT, product_name VARCHAR(100), quantity INT, price_at_purchase DECIMAL(10,2), FOREIGN KEY (order_id) REFERENCES ORDER_RECEIPT(id))",
  // 13. PRODUCT
  "CREATE TABLE PRODUCT (product_id INT PRIMARY KEY AUTO_INCREMENT, farmer_id INT, category VARCHAR(50), name VARCHAR(100), price DECIMAL(10,2), stock_quantity INT DEFAULT 100, unit VARCHAR(20), FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id))",
  // 14. NOTIFICATION
  "CREATE TABLE NOTIFICATION (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, title VARCHAR(100), message TEXT, type VARCHAR(20), is_read BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)",
  // 15. SEED DATA
  "INSERT INTO CROP (crop_name, variety, season, ideal_ph_min, ideal_ph_max) VALUES ('Wheat', 'Lok-1', 'Rabi', 6.0, 7.5), ('Tomato', 'Organic', 'Kharif', 5.5, 7.0)",
  "INSERT INTO FARMER_LOGIN (username, password) VALUES ('ravi', 'ravi123')",
  "INSERT INTO FARMER (name, login_id, district) VALUES ('Ravi Kumar', 1, 'Kolar')",
  "INSERT INTO FARM (farmer_id, area_hectares, soil_type) VALUES (1, 2.5, 'Loamy')",
  "INSERT INTO PRODUCT (farmer_id, category, name, price, stock_quantity, unit) VALUES (1, 'Seeds', 'Premium Wheat Seeds', 600, 100, 'kg'), (1, 'Fertilizers', 'DAP (50kg)', 1350, 50, 'bag')"
];

const triggers = [
`CREATE TRIGGER trg_soil_ph_alert AFTER INSERT ON SOIL_READING FOR EACH ROW
BEGIN
    DECLARE v_ph_min DECIMAL(3,1) DEFAULT 6.0;
    DECLARE v_ph_max DECIMAL(3,1) DEFAULT 8.0;
    DECLARE v_farmer_id INT;
    SELECT farmer_id INTO v_farmer_id FROM FARM WHERE farm_id = NEW.farm_id;
    IF NEW.ph_level < v_ph_min OR NEW.ph_level > v_ph_max THEN
        INSERT INTO ADVISORY (farmer_id, farm_id, issued_date, advisory_type, recommendation, trigger_source)
        VALUES (v_farmer_id, NEW.farm_id, CURDATE(), 'pH Alert', 'pH outside safe range', 'SOIL_TRIGGER');
        INSERT INTO NOTIFICATION (user_id, title, message, type)
        VALUES (v_farmer_id, 'pH Alert 🚨', 'Soil pH level is critical!', 'alert');
    END IF;
END;`,
`CREATE TRIGGER trg_update_stock AFTER INSERT ON ORDER_ITEM FOR EACH ROW
BEGIN
    UPDATE PRODUCT SET stock_quantity = stock_quantity - NEW.quantity WHERE name = NEW.product_name;
END;`
];

db.connect(async (err) => {
  if (err) { console.error("MySQL Connection Error:", err); process.exit(1); }
  console.log("MySQL Connected. Starting clean setup...");

  for (const sql of setupStatements) {
    try {
      await db.promise().query(sql);
      console.log("Executed: " + sql.substring(0, 40) + "...");
    } catch (e) {
      console.error("Statement Error:", e.message);
    }
  }

  for (const t of triggers) {
    try {
      await db.promise().query(t);
      console.log("Trigger Created.");
    } catch (e) {
      console.error("Trigger Error:", e.message);
    }
  }

  console.log("Database reset complete. ✅");
  process.exit(0);
});
