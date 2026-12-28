import { getDB } from './db';

export async function initDatabase() {
  const db = await getDB();

  await db.execAsync(`
    PRAGMA journal_mode = WAL; 

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT,
      role TEXT DEFAULT 'user'
    );


    CREATE TABLE IF NOT EXISTS store_info (
      key TEXT PRIMARY KEY,
      value TEXT
    );



    -- 1. جدول الأقسام الرئيسية
    CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL
    );


    -- 2. جدول الأقسام الفرعية
    CREATE TABLE IF NOT EXISTS sub_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL
    );


    -- 3. جدول الموردين
    CREATE TABLE IF NOT EXISTS suppliers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL
    );

    -- 4. جدول المنتجات 
    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code INTEGER UNIQUE,
        name TEXT NOT NULL,
        category TEXT,
        sub_category TEXT,
        supplier TEXT,
        wholesale_price REAL DEFAULT 0,
        profit_margin REAL DEFAULT 0, 
        selling_price REAL DEFAULT 0,
        image_uri TEXT,
        quantity INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS stock_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        operation_type TEXT NOT NULL,
        total_quantity INTEGER DEFAULT 0,
        total_wholesale REAL DEFAULT 0,
        products TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT DEFAULT 'عميل جديد',
      customer_phone TEXT DEFAULT '00',
      total_qty INTEGER NOT NULL DEFAULT 0,
      discount_value REAL NOT NULL DEFAULT 0,
      net_price REAL NOT NULL DEFAULT 0,
      net_profit REAL NOT NULL DEFAULT 0,
      items_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT DEFAULT 'عميل جديد',
      customer_phone TEXT DEFAULT '00',
      total_qty INTEGER NOT NULL DEFAULT 0,
      discount_value REAL NOT NULL DEFAULT 0,
      net_price REAL NOT NULL DEFAULT 0,
      net_profit REAL NOT NULL DEFAULT 0,
      items_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );


   
    CREATE TABLE IF NOT EXISTS dailySalesDate (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL
    );
   

  `);

  const existingUsers = await db.getAllAsync('SELECT * FROM users');
  if (existingUsers.length === 0) {
    await db.runAsync(
      'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
      ['a', 'a', 'admin']
    );

    await db.runAsync(
      'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
      ['u', 'u', 'user']
    );
  }


  const store_info = await db.getAllAsync('SELECT * FROM store_info');
  if (store_info.length === 0) {
    await db.runAsync('INSERT INTO store_info (key, value) VALUES (?, ?)', ['invoice_note', 'شكرا لتعاملكم معنا']);
    await db.runAsync('INSERT INTO store_info (key, value) VALUES (?, ?)', ['whatsapp_msg', 'مرحبا']);
    await db.runAsync('INSERT INTO store_info (key, value) VALUES (?, ?)', ['shop_name', 'X STORE']);
  }

}