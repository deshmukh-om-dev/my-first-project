const mysql = require("mysql2");
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "root",
  database: "agrhi_db"
});

db.connect(err => {
  if (err) { console.error(err); process.exit(1); }
  db.query("SHOW TABLES", (err, tables) => {
    console.log("Tables:", tables);
    db.query("DESCRIBE ORDER_RECEIPT", (err, cols) => {
      console.log("ORDER_RECEIPT Columns:", cols);
      process.exit(0);
    });
  });
});
