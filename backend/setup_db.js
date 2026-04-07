const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "root",
  multipleStatements: true
});

const statements = [
  "CREATE DATABASE IF NOT EXISTS agrhi_db",
  "USE agrhi_db",
  "CREATE TABLE IF NOT EXISTS FARMER (farmer_id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(100) NOT NULL, phone VARCHAR(15), village VARCHAR(100), district VARCHAR(100), state VARCHAR(50), login_id INT)",
  "CREATE TABLE IF NOT EXISTS FARMER_LOGIN (id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL, password VARCHAR(100) NOT NULL)",
  "CREATE TABLE IF NOT EXISTS CUSTOMER (customer_id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL, password VARCHAR(100) NOT NULL, email VARCHAR(100), city VARCHAR(50))",
  "CREATE TABLE IF NOT EXISTS FARM (farm_id INT PRIMARY KEY AUTO_INCREMENT, farmer_id INT NOT NULL, area_hectares DECIMAL(6,2), soil_type VARCHAR(50), location_coords VARCHAR(50), FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id))",
  "CREATE TABLE IF NOT EXISTS CROP (crop_id INT PRIMARY KEY AUTO_INCREMENT, crop_name VARCHAR(100) NOT NULL, variety VARCHAR(100), season VARCHAR(20), ideal_ph_min DECIMAL(3,1), ideal_ph_max DECIMAL(3,1))",
  "CREATE TABLE IF NOT EXISTS PLANTING_RECORD (record_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, crop_id INT NOT NULL, sow_date DATE, harvest_date DATE, yield_kg DECIMAL(10,2), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id), FOREIGN KEY (crop_id) REFERENCES CROP(crop_id))",
  "CREATE TABLE IF NOT EXISTS SOIL_READING (reading_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, reading_date DATE NOT NULL, nitrogen DECIMAL(6,2), phosphorus DECIMAL(6,2), potassium DECIMAL(6,2), ph_level DECIMAL(4,2), moisture_pct DECIMAL(5,2), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id))",
  "CREATE TABLE IF NOT EXISTS WEATHER_LOG (log_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, log_date DATE NOT NULL, rainfall_mm DECIMAL(6,2), temp_max DECIMAL(5,2), temp_min DECIMAL(5,2), humidity_pct DECIMAL(5,2), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id))",
  "CREATE TABLE IF NOT EXISTS PEST_REPORT (pest_id INT PRIMARY KEY AUTO_INCREMENT, farm_id INT NOT NULL, crop_id INT NOT NULL, report_date DATE NOT NULL, pest_name VARCHAR(100), severity ENUM('Low','Medium','High','Critical'), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id), FOREIGN KEY (crop_id) REFERENCES CROP(crop_id))",
  "CREATE TABLE IF NOT EXISTS ADVISORY (advisory_id INT PRIMARY KEY AUTO_INCREMENT, farmer_id INT NOT NULL, farm_id INT NOT NULL, issued_date DATE NOT NULL, advisory_type VARCHAR(50), recommendation TEXT, trigger_source VARCHAR(50), FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id), FOREIGN KEY (farm_id) REFERENCES FARM(farm_id))",
  "CREATE TABLE IF NOT EXISTS ORDER_RECEIPT (id INT PRIMARY KEY AUTO_INCREMENT, buyer_type VARCHAR(50), buyer_id INT, seller_id INT, total_amount DECIMAL(10,2), receipt_number VARCHAR(20) UNIQUE, order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, status VARCHAR(50) DEFAULT 'Processing')",
  "CREATE TABLE IF NOT EXISTS ORDER_ITEM (order_item_id INT PRIMARY KEY AUTO_INCREMENT, order_id INT, product_name VARCHAR(100), quantity INT, price_at_purchase DECIMAL(10,2), FOREIGN KEY (order_id) REFERENCES ORDER_RECEIPT(id))",
  "CREATE TABLE IF NOT EXISTS PRODUCT (product_id INT PRIMARY KEY AUTO_INCREMENT, farmer_id INT, category VARCHAR(50), name VARCHAR(100), price DECIMAL(10,2), stock_quantity INT DEFAULT 100, unit VARCHAR(20), FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id))",
  "CREATE TABLE IF NOT EXISTS NOTIFICATION (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, title VARCHAR(100), message TEXT, type VARCHAR(20), is_read BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS REVIEW (id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT, product_id INT, rating INT, comment TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS DISCOUNT_RULE (id INT AUTO_INCREMENT PRIMARY KEY, product_id INT, min_qty INT, discount_pct DECIMAL(5,2))",
  "CREATE TABLE IF NOT EXISTS SERVICE_RENTAL (rental_id INT AUTO_INCREMENT PRIMARY KEY, farmer_id INT NOT NULL, equipment_name VARCHAR(100) NOT NULL, price_per_day DECIMAL(10,2), available BOOLEAN DEFAULT TRUE, listed_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (farmer_id) REFERENCES FARMER(farmer_id))",
  "INSERT IGNORE INTO CROP (crop_id, crop_name, variety, season, ideal_ph_min, ideal_ph_max) VALUES (1, 'Wheat', 'Lok-1', 'Rabi', 6.0, 7.5), (2, 'Tomato', 'Organic', 'Kharif', 5.5, 7.0)",
  "INSERT IGNORE INTO FARMER_LOGIN (id, username, password) VALUES (1, 'ravi', 'ravi123')",
  "INSERT IGNORE INTO FARMER (farmer_id, name, login_id, district) VALUES (1, 'Ravi Kumar', 1, 'Kolar')",
  "INSERT IGNORE INTO FARM (farm_id, farmer_id, area_hectares, soil_type) VALUES (1, 1, 2.5, 'Loamy')",
  "INSERT IGNORE INTO PLANTING_RECORD (farm_id, crop_id, sow_date, yield_kg) VALUES (1, 1, '2025-11-01', 1200), (1, 1, '2026-03-01', 1450)",
  "INSERT IGNORE INTO PRODUCT (product_id, farmer_id, category, name, price, stock_quantity, unit) VALUES (1, 1, 'Seeds', 'Premium Wheat Seeds', 600, 100, 'kg'), (2, 1, 'Fertilizers', 'DAP (50kg)', 1350, 50, 'bag')",
  "DROP TRIGGER IF EXISTS trg_soil_ph_alert",
  "DROP TRIGGER IF EXISTS trg_drought_alert",
  "DROP TRIGGER IF EXISTS trg_update_stock",
  "DROP TRIGGER IF EXISTS trg_low_stock_notif",
  "DROP TRIGGER IF EXISTS trg_order_placed_notif"
];

const triggerSql1 = `
CREATE TRIGGER trg_soil_ph_alert
AFTER INSERT ON SOIL_READING
FOR EACH ROW
BEGIN
    DECLARE v_ph_min DECIMAL(3,1) DEFAULT 6.0;
    DECLARE v_ph_max DECIMAL(3,1) DEFAULT 8.0;
    DECLARE v_farmer_id INT;
    SELECT farmer_id INTO v_farmer_id FROM FARM WHERE farm_id = NEW.farm_id;
    IF NEW.ph_level < v_ph_min OR NEW.ph_level > v_ph_max THEN
        INSERT INTO ADVISORY (farmer_id, farm_id, issued_date, advisory_type, recommendation, trigger_source)
        VALUES (v_farmer_id, NEW.farm_id, CURDATE(), 'pH Alert', 'pH outside safe range', 'SOIL_TRIGGER');
        INSERT INTO NOTIFICATION (user_id, title, message, type)
        VALUES (v_farmer_id, 'pH Alert 🚨', 'Soil pH level is critical at your farm!', 'alert');
    END IF;
END;
`;

const triggerSql2 = `
CREATE TRIGGER trg_drought_alert
AFTER INSERT ON WEATHER_LOG
FOR EACH ROW
BEGIN
    DECLARE v_farmer_id INT;
    SELECT farmer_id INTO v_farmer_id FROM FARM WHERE farm_id = NEW.farm_id;
    IF NEW.rainfall_mm < 1.0 THEN
        INSERT INTO ADVISORY (farmer_id, farm_id, issued_date, advisory_type, recommendation, trigger_source)
        VALUES (v_farmer_id, NEW.farm_id, CURDATE(), 'Rain Alert', 'Low rainfall logged', 'WEATHER_TRIGGER');
        INSERT INTO NOTIFICATION (user_id, title, message, type)
        VALUES (v_farmer_id, 'Low Rainfall 🌦️', 'Minimal rainfall detected. Check irrigation.', 'info');
    END IF;
END;
`;

const triggerSql3 = `
CREATE TRIGGER trg_update_stock
AFTER INSERT ON ORDER_ITEM
FOR EACH ROW
BEGIN
    UPDATE PRODUCT SET stock_quantity = stock_quantity - NEW.quantity 
    WHERE name = NEW.product_name;
END;
`;

const triggerSql4 = `
CREATE TRIGGER trg_low_stock_notif
AFTER UPDATE ON PRODUCT
FOR EACH ROW
BEGIN
    IF NEW.stock_quantity < 10 AND OLD.stock_quantity >= 10 THEN
        INSERT INTO NOTIFICATION (user_id, title, message, type)
        VALUES (NEW.farmer_id, 'Low Stock Alert 📦', CONCAT('Your product ', NEW.name, ' is running low (', NEW.stock_quantity, ' left).'), 'warning');
    END IF;
END;
`;

const triggerSql5 = `
CREATE TRIGGER trg_order_placed_notif
AFTER INSERT ON ORDER_RECEIPT
FOR EACH ROW
BEGIN
    INSERT INTO NOTIFICATION (user_id, title, message, type)
    VALUES (NEW.buyer_id, 'Order Confirmed! 🎉', CONCAT('Your order ', NEW.receipt_number, ' has been placed successfully.'), 'success');
END;
`;

db.connect(async (err) => {
  if (err) {
    console.error("DB Connection failed:", err);
    process.exit(1);
  }
  console.log("Connected. Starting setup...");

  // Run all table creations first
  for (const sql of statements) {
    try {
      await db.promise().query(sql);
      console.log("Success:", sql.substring(0, 50) + "...");
    } catch (e) {
      console.error("Statement Error:", e.message);
    }
  }

  // Run triggers separately (AFTER tables exist)
  const triggers = [triggerSql1, triggerSql2, triggerSql3, triggerSql4, triggerSql5];
  for (const t of triggers) {
    try {
      await db.promise().query(t);
      console.log("Trigger Created Successfully.");
    } catch (e) {
      console.error("Trigger Error:", e.message);
    }
  }

  console.log("Setup complete ✅");
  process.exit(0);
});
