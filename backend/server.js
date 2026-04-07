const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// DB connection pool
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "root",
  database: "agrhi_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

console.log("MySQL Pool Created ✅");

// ======================= BASIC TEST =======================
app.get("/", (req, res) => res.send("AGRHI Backend Running ✅"));

// ======================= AUTH =======================
app.post("/farmer/signup", (req, res) => {
  const { username, password } = req.body;
  db.query("INSERT INTO FARMER_LOGIN (username, password) VALUES (?, ?)", [username, password], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "Username already exists ❌" });
      return res.status(500).json({ message: "Database error ❌" });
    }
    // Auto-create a FARMER profile row linked to login
    const loginId = result.insertId;
    db.query("INSERT INTO FARMER (name, login_id) VALUES (?, ?)", [username, loginId], () => {});
    res.json({ message: "Farmer Registered ✅", login_id: loginId });
  });
});

app.post("/customer/signup", (req, res) => {
  const { username, password, email, city } = req.body;
  db.query("INSERT INTO CUSTOMER (username, password, email, city) VALUES (?, ?, ?, ?)", [username, password, email, city], (err) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "Username already exists ❌" });
      return res.status(500).json({ message: "Database error ❌" });
    }
    res.json({ message: "Customer Registered ✅" });
  });
});

app.post("/login", (req, res) => {
  const { username, password, role } = req.body;
  const table = role === "farmer" ? "FARMER_LOGIN" : "CUSTOMER";
  db.query(`SELECT * FROM ${table} WHERE username=? AND password=?`, [username, password], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    if (result.length > 0) {
      res.json({ message: "Login Success ✅", id: result[0].id });
    } else {
      res.json({ message: "Invalid Credentials ❌" });
    }
  });
});

// ======================= FARMER PROFILE =======================
app.get("/farmer/profile/:username", (req, res) => {
  const sql = `SELECT f.*, fl.username FROM FARMER f 
               JOIN FARMER_LOGIN fl ON f.login_id = fl.id
               WHERE fl.username = ?`;
  db.query(sql, [req.params.username], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error", error: err });
    res.json(result[0] || {});
  });
});

app.put("/farmer/profile/:username", (req, res) => {
  const { name, phone, village, district, state } = req.body;
  const sql = `UPDATE FARMER f 
               JOIN FARMER_LOGIN fl ON f.login_id = fl.id
               SET f.name=?, f.phone=?, f.village=?, f.district=?, f.state=?
               WHERE fl.username=?`;
  db.query(sql, [name, phone, village, district, state, req.params.username], (err) => {
    if (err) return res.status(500).json({ message: "DB Error", error: err });
    res.json({ message: "Profile updated ✅" });
  });
});

// ======================= CUSTOMER PROFILE =======================
app.get("/customer/profile/:username", (req, res) => {
  db.query("SELECT * FROM CUSTOMER WHERE username = ?", [req.params.username], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error", error: err });
    res.json(result[0] || {});
  });
});

// ======================= FARM =======================
app.get("/farms/:username", (req, res) => {
  const sql = `SELECT farm.* FROM FARM farm
               JOIN FARMER f ON farm.farmer_id = f.farmer_id
               JOIN FARMER_LOGIN fl ON f.login_id = fl.id
               WHERE fl.username = ?`;
  db.query(sql, [req.params.username], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error", error: err });
    res.json(result);
  });
});

app.post("/farms/:username", (req, res) => {
  const { area_hectares, soil_type, location_coords } = req.body;
  const sql = `INSERT INTO FARM (farmer_id, area_hectares, soil_type, location_coords)
               SELECT farmer_id, ?, ?, ? FROM FARMER WHERE login_id=(SELECT id FROM FARMER_LOGIN WHERE username=?)`;
  db.query(sql, [area_hectares, soil_type, location_coords, req.params.username], (err) => {
    if (err) return res.status(500).json({ message: "DB Error", error: err });
    res.json({ message: "Farm registered ✅" });
  });
});

// ======================= CROPS =======================
app.get("/crops", (req, res) => {
  db.query("SELECT * FROM CROP", (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    res.json(result);
  });
});

// ======================= PLANTING RECORDS =======================
app.post("/plantings", (req, res) => {
  const { farm_id, crop_id, sow_date, harvest_date, yield_kg } = req.body;
  db.query(
    "INSERT INTO PLANTING_RECORD (farm_id, crop_id, sow_date, harvest_date, yield_kg) VALUES (?,?,?,?,?)",
    [farm_id, crop_id, sow_date, harvest_date, yield_kg],
    (err) => {
      if (err) return res.status(500).json({ message: "DB Error", error: err });
      res.json({ message: "Planting record saved ✅" });
    }
  );
});

app.get("/plantings/:farm_id", (req, res) => {
  const sql = `SELECT pr.*, c.crop_name, c.variety FROM PLANTING_RECORD pr 
               JOIN CROP c ON pr.crop_id = c.crop_id WHERE pr.farm_id=? ORDER BY pr.sow_date DESC`;
  db.query(sql, [req.params.farm_id], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    res.json(result);
  });
});

// ======================= SOIL READINGS =======================
app.post("/soil", (req, res) => {
  const { farm_id, reading_date, nitrogen, phosphorus, potassium, ph_level, moisture_pct } = req.body;
  db.query(
    "INSERT INTO SOIL_READING (farm_id, reading_date, nitrogen, phosphorus, potassium, ph_level, moisture_pct) VALUES (?,?,?,?,?,?,?)",
    [farm_id, reading_date, nitrogen, phosphorus, potassium, ph_level, moisture_pct],
    (err) => {
      if (err) return res.status(500).json({ message: "DB Error", error: err });

      // AUTO-generate advisory if pH is low/high
      if (ph_level < 5.5) {
        const rec = `Soil pH is critically low (${ph_level}). Apply agricultural lime to raise pH above 6.0.`;
        const farmer_id_sql = "SELECT farmer_id FROM FARM WHERE farm_id=?";
        db.query(farmer_id_sql, [farm_id], (e2, rows) => {
          if (!e2 && rows.length > 0) {
            db.query("INSERT INTO ADVISORY (farmer_id, farm_id, issued_date, advisory_type, recommendation, trigger_source) VALUES (?,?,CURDATE(),'pH',?,'SOIL_TRIGGER')",
              [rows[0].farmer_id, farm_id, rec]);
          }
        });
      } else if (ph_level > 8.0) {
        const rec = `Soil pH is too high (${ph_level}). Apply sulfur or acidic fertilizers to reduce pH.`;
        db.query("SELECT farmer_id FROM FARM WHERE farm_id=?", [farm_id], (e2, rows) => {
          if (!e2 && rows.length > 0) {
            db.query("INSERT INTO ADVISORY (farmer_id, farm_id, issued_date, advisory_type, recommendation, trigger_source) VALUES (?,?,CURDATE(),'pH',?,'SOIL_TRIGGER')",
              [rows[0].farmer_id, farm_id, rec]);
          }
        });
      }
      res.json({ message: "Soil reading saved. Advisory auto-generated if triggered ✅" });
    }
  );
});

app.get("/soil/:farm_id", (req, res) => {
  db.query("SELECT * FROM SOIL_READING WHERE farm_id=? ORDER BY reading_date DESC LIMIT 10", [req.params.farm_id], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    res.json(result);
  });
});

// ======================= WEATHER LOG =======================
app.post("/weather", (req, res) => {
  const { farm_id, log_date, rainfall_mm, temp_max, temp_min, humidity_pct } = req.body;
  db.query(
    "INSERT INTO WEATHER_LOG (farm_id, log_date, rainfall_mm, temp_max, temp_min, humidity_pct) VALUES (?,?,?,?,?,?)",
    [farm_id, log_date, rainfall_mm, temp_max, temp_min, humidity_pct],
    (err) => {
      if (err) return res.status(500).json({ message: "DB Error", error: err });

      // AUTO-alert if no rainfall (drought risk)
      if (parseFloat(rainfall_mm) === 0) {
        db.query("SELECT farmer_id FROM FARM WHERE farm_id=?", [farm_id], (e2, rows) => {
          if (!e2 && rows.length > 0) {
            db.query("INSERT INTO ADVISORY (farmer_id, farm_id, issued_date, advisory_type, recommendation, trigger_source) VALUES (?,?,CURDATE(),'Irrigation','Rainfall: 0mm logged today. Trigger drip/sprinkler irrigation immediately to avoid crop stress.','WEATHER_TRIGGER')",
              [rows[0].farmer_id, farm_id]);
          }
        });
      }
      res.json({ message: "Weather log saved. Drought alert triggered if needed ✅" });
    }
  );
});

// ======================= PEST REPORTS =======================
app.post("/pests", (req, res) => {
  const { farm_id, crop_id, report_date, pest_name, severity } = req.body;
  db.query(
    "INSERT INTO PEST_REPORT (farm_id, crop_id, report_date, pest_name, severity) VALUES (?,?,?,?,?)",
    [farm_id, crop_id, report_date, pest_name, severity],
    (err) => {
      if (err) return res.status(500).json({ message: "DB Error", error: err });

      // Auto-generate pest advisory for Medium/High/Critical
      if (["Medium", "High", "Critical"].includes(severity)) {
        db.query("SELECT farmer_id FROM FARM WHERE farm_id=?", [farm_id], (e2, rows) => {
          if (!e2 && rows.length > 0) {
            const rec = `${severity} outbreak of "${pest_name}" detected. Apply appropriate pesticide immediately and isolate affected area.`;
            db.query("INSERT INTO ADVISORY (farmer_id, farm_id, issued_date, advisory_type, recommendation, trigger_source) VALUES (?,?,CURDATE(),'Pest',?,'PEST_TRIGGER')",
              [rows[0].farmer_id, farm_id, rec]);
          }
        });
      }
      res.json({ message: "Pest report logged. Advisory generated if severity is Medium+ ✅" });
    }
  );
});

app.get("/pests/:farm_id", (req, res) => {
  db.query("SELECT * FROM PEST_REPORT WHERE farm_id=? ORDER BY report_date DESC", [req.params.farm_id], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    res.json(result);
  });
});

// ======================= ADVISORIES =======================
app.get("/advisories/:username", (req, res) => {
  const sql = `SELECT a.* FROM ADVISORY a 
               JOIN FARMER f ON a.farmer_id = f.farmer_id
               JOIN FARMER_LOGIN fl ON f.login_id = fl.id
               WHERE fl.username = ? ORDER BY a.issued_date DESC`;
  db.query(sql, [req.params.username], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

// ======================= ANALYTICS =======================
app.get("/analytics/yield/:username", (req, res) => {
  const sql = `
    SELECT c.crop_name, pr.sow_date, pr.yield_kg 
    FROM PLANTING_RECORD pr
    JOIN FARM f ON pr.farm_id = f.farm_id
    JOIN FARMER fr ON f.farmer_id = fr.farmer_id
    JOIN FARMER_LOGIN fl ON fr.login_id = fl.id
    JOIN CROP c ON pr.crop_id = c.crop_id
    WHERE fl.username = ?
    ORDER BY pr.sow_date ASC`;
  db.query(sql, [req.params.username], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

app.get("/analytics/pests", (req, res) => {
  const sql = `
    SELECT fa.district, COUNT(*) as total_reports, GROUP_CONCAT(DISTINCT pr.pest_name) as pests
    FROM PEST_REPORT pr
    JOIN FARM f ON pr.farm_id = f.farm_id
    JOIN FARMER fa ON f.farmer_id = fa.farmer_id
    GROUP BY fa.district`;
  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

// ======================= MARKETPLACE: PRODUCTS =======================
app.get("/products", (req, res) => {
  db.query("SELECT * FROM PRODUCT", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

app.post("/products", (req, res) => {
  const { farmer_id, category, name, price, stock_quantity, unit } = req.body;
  db.query("INSERT INTO PRODUCT (farmer_id, category, name, price, stock_quantity, unit) VALUES (?, ?, ?, ?, ?, ?)", [farmer_id, category, name, price, stock_quantity, unit], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Product listed ✅" });
  });
});

// ======================= MARKETPLACE: SERVICES =======================
app.get("/services", (req, res) => {
  db.query("SELECT * FROM SERVICE_RENTAL", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result);
  });
});

app.post("/services", (req, res) => {
  const { farmer_id, equipment_name, price_per_day } = req.body;
  db.query("INSERT INTO SERVICE_RENTAL (farmer_id, equipment_name, price_per_day) VALUES (?, ?, ?)", [farmer_id, equipment_name, price_per_day], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Equipment listed ✅" });
  });
});

// ======================= BILLING/RECEIPTS =======================
app.post("/checkout", (req, res) => {
  const { buyer_type, buyer_id, seller_id, total_amount, items } = req.body;
  const receipt_number = 'REC-' + Math.floor(Math.random() * 1000000) + '-' + Date.now().toString().slice(-4);
  
  db.query("INSERT INTO ORDER_RECEIPT (buyer_type, buyer_id, seller_id, total_amount, receipt_number) VALUES (?, ?, ?, ?, ?)", 
    [buyer_type, buyer_id, seller_id, total_amount, receipt_number], (err, results) => {
    
    if (err) {
      console.error("Checkout Error (ORDER_RECEIPT):", err);
      return res.status(500).json({ error: err.message });
    }

    const orderId = results.insertId;
    if(items && Array.isArray(items) && items.length > 0) {
      const itemValues = items.map(i => [orderId, i.name, i.qty || i.quantity || 1, i.price]);
      db.query("INSERT INTO ORDER_ITEM (order_id, product_name, quantity, price_at_purchase) VALUES ?", [itemValues], (err2) => {
        if(err2) {
          console.error("Checkout Error (ORDER_ITEM):", err2);
          return res.status(500).json({ error: err2.message });
        }
        res.json({ message: "Order Placed ✅", receipt_number, order_id: orderId });
      });
    } else {
      res.json({ message: "Order Placed (No Items) ✅", receipt_number, order_id: orderId });
    }
  });
});

app.get("/bills/:username", (req, res) => {
  const { username } = req.params;
  // First find if it's a customer or farmer
  const findCustomer = "SELECT customer_id as id, 'Customer' as type FROM CUSTOMER WHERE username = ?";
  const findFarmer = "SELECT f.farmer_id as id, 'Farmer' as type FROM FARMER f JOIN FARMER_LOGIN fl ON f.login_id = fl.id WHERE fl.username = ?";

  db.query(findCustomer, [username], (err1, res1) => {
    if (!err1 && res1.length > 0) {
      const { id, type } = res1[0];
      db.query("SELECT *, total_amount as total_amount FROM ORDER_RECEIPT WHERE buyer_id = ? AND buyer_type = ? ORDER BY id DESC", [id, type], (err, bills) => {
         if (err) return res.status(500).json(err);
         res.json(bills);
      });
    } else {
      db.query(findFarmer, [username], (err2, res2) => {
        if (!err2 && res2.length > 0) {
          const { id, type } = res2[0];
          db.query("SELECT *, total_amount as total_amount FROM ORDER_RECEIPT WHERE buyer_id = ? AND buyer_type = ? ORDER BY id DESC", [id, type], (err, bills) => {
            if (err) return res.status(500).json(err);
            res.json(bills);
          });
        } else {
          res.json([]);
        }
      });
    }
  });
});

// ======================= AI CHATBOT =======================
app.post("/chat", (req, res) => {
  const { message } = req.body;
  let reply = "I'm your AGRHI assistant. How can I help with your farming or shopping today?";
  
  const msg = message.toLowerCase();
  if (msg.includes("yield")) reply = "You can view your yield trends in the Analytics tab. We use moving averages for accuracy.";
  else if (msg.includes("soil")) reply = "Soil health is critical! Check the 'Farm Input' tab to run a diagnostic.";
  else if (msg.includes("order")) reply = "Track your recent purchases in the 'My Orders' section with live status updates.";
  else if (msg.includes("scheme")) reply = "Government schemes like PM-KISAN are available in the 'Schemes' section. Check your eligibility there!";
  
  res.json({ reply });
});

// ======================= PRO FEATURES: RECOMMENDATIONS & ANALYTICS =======================
// 1. Smart Recommendations Engine
app.get("/recommendations/:username", async (req, res) => {
  const { username } = req.params;
  try {
    const [user] = await db.promise().query("SELECT customer_id FROM CUSTOMER WHERE username = ?", [username]);
    if (!user.length) return res.status(404).json({ error: "User not found" });
    const userId = user[0].customer_id;

    // A. Trending Items (Most ordered overall)
    const [trending] = await db.promise().query(`
      SELECT name, price, COUNT(*) as order_count 
      FROM ORDER_ITEM 
      GROUP BY name 
      ORDER BY order_count DESC 
      LIMIT 4
    `);

    // B. Personalized (Same category as past purchases)
    const [personalized] = await db.promise().query(`
      SELECT p.name, p.price, p.category 
      FROM PRODUCT p 
      WHERE p.category IN (
        SELECT DISTINCT pr.category 
        FROM ORDER_ITEM oi 
        JOIN PRODUCT pr ON oi.product_name = pr.name 
        JOIN ORDER_RECEIPT rec ON oi.order_id = rec.id 
        WHERE rec.buyer_id = ?
      )
      AND p.name NOT IN (
        SELECT DISTINCT product_name 
        FROM ORDER_ITEM oi 
        JOIN ORDER_RECEIPT rec ON oi.order_id = rec.id 
        WHERE rec.buyer_id = ?
      )
      LIMIT 4
    `, [userId, userId]);

    res.json({ trending, personalized });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Spending Analytics (Aggregations)
app.get("/analytics/:username", async (req, res) => {
  const { username } = req.params;
  try {
    const [user] = await db.promise().query("SELECT customer_id FROM CUSTOMER WHERE username = ?", [username]);
    if (!user.length) return res.status(404).json({ error: "User not found" });
    const userId = user[0].customer_id;

    // Monthly Spending
    const [monthly] = await db.promise().query(`
      SELECT MONTHNAME(order_date) as month, SUM(total_amount) as spend 
      FROM ORDER_RECEIPT 
      WHERE buyer_id = ? 
      GROUP BY MONTH(order_date) 
      ORDER BY MONTH(order_date)
    `, [userId]);

    // Category Spending
    const [categorySpend] = await db.promise().query(`
      SELECT pr.category as name, SUM(oi.price_at_purchase * oi.quantity) as spend 
      FROM ORDER_ITEM oi 
      JOIN PRODUCT pr ON oi.product_name = pr.name 
      JOIN ORDER_RECEIPT rec ON oi.order_id = rec.id 
      WHERE rec.buyer_id = ? 
      GROUP BY pr.category
    `, [userId]);

    res.json({ monthly, categorySpend });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Notification Center
app.get("/notifications/:username", async (req, res) => {
  const { username } = req.params;
  try {
    const [user] = await db.promise().query("SELECT customer_id FROM CUSTOMER WHERE username = ?", [username]);
    if (!user.length) return res.status(404).json({ error: "User not found" });
    const userId = user[0].customer_id;

    const [notifs] = await db.promise().query("SELECT * FROM NOTIFICATION WHERE user_id = ? ORDER BY created_at DESC LIMIT 10", [userId]);
    res.json(notifs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 404 Catch-all (Returns JSON instead of HTML)
app.use((req, res) => {
  res.status(404).json({ error: "Route not found", message: `The route ${req.originalUrl} does not exist.` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error", message: err.message });
});

// ======================= START SERVER =======================
app.listen(5000, () => console.log("AGRHI Server running on port 5000"));