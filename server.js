import express from "express";
import pool from "./db.js";
import cookieParser from "cookie-parser";
import crypto from "crypto";
import path from "path";

const app = express();
const __dirname = path.resolve();

app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

const MAX_POSTS = 200;

// Assign a random token if user doesn’t have one
app.use((req, res, next) => {
  if (!req.cookies.userToken) {
    const token = crypto.randomBytes(16).toString("hex");
    res.cookie("userToken", token, { maxAge: 1000 * 60 * 60 * 24 * 30 });
  }
  next();
});

// Fetch latest 200 posts
app.get("/api/blogs", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM blogs ORDER BY id DESC LIMIT ?", [MAX_POSTS]);
  res.json(rows);
});

// Create new blog
app.post("/api/blogs", async (req, res) => {
  const { content } = req.body;
  const authorToken = req.cookies.userToken;
  if (!content || content.trim() === "") return res.status(400).json({ error: "Empty post" });

  await pool.query("INSERT INTO blogs (content, author_token) VALUES (?, ?)", [content, authorToken]);
  await pool.query(`
    DELETE FROM blogs 
    WHERE id NOT IN (SELECT id FROM (SELECT id FROM blogs ORDER BY id DESC LIMIT ?) AS sub)
  `, [MAX_POSTS]);

  res.json({ success: true });
});

// Edit blog (only author)
app.put("/api/blogs/:id", async (req, res) => {
  const { id } = req.params;
  const { content } = req.body;
  const authorToken = req.cookies.userToken;

  const [rows] = await pool.query("SELECT * FROM blogs WHERE id = ?", [id]);
  if (!rows.length) return res.status(404).json({ error: "Not found" });
  if (rows[0].author_token !== authorToken) return res.status(403).json({ error: "Unauthorized" });

  await pool.query("UPDATE blogs SET content = ? WHERE id = ?", [content, id]);
  res.json({ success: true });
});

// Delete blog (only author)
app.delete("/api/blogs/:id", async (req, res) => {
  const { id } = req.params;
  const authorToken = req.cookies.userToken;

  const [rows] = await pool.query("SELECT * FROM blogs WHERE id = ?", [id]);
  if (!rows.length) return res.status(404).json({ error: "Not found" });
  if (rows[0].author_token !== authorToken) return res.status(403).json({ error: "Unauthorized" });

  await pool.query("DELETE FROM blogs WHERE id = ?", [id]);
  res.json({ success: true });
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));
