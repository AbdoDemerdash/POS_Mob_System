import { getDB } from './db';
import { initDatabase } from './initDatabase';

//  All users
export async function getUsers() {
  const db = await getDB();
  try {
    const users = await db.getAllAsync('SELECT * FROM users');
    return users;
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
}

//  updateUsers
export async function updateUserByRole(role, newUsername, newPassword) {
  const db = await getDB();
  try {
    await db.runAsync(
      'UPDATE users SET username = ?, password = ? WHERE role = ?',
      [newUsername, newPassword, role]
    );
    return true;

  } catch (error) {
    console.error('Error updating user:', error);
    return false;
  }
}


//  store_info
export async function getStoreInfo() {
  const db = await getDB();
  try {
    const store_info = await db.getAllAsync('SELECT * FROM store_info');
    return store_info;
  } catch (error) {
    console.error('Error fetching store_info:', error);
    return [];
  }
}

//  update store_info
export async function updateStoreInfo(key, text) {
  const db = await getDB();
  try {
    await db.runAsync(
      'UPDATE store_info SET value = ? WHERE key = ?',
      [text, key]
    );
    return true;

  } catch (error) {
    console.error('Error updating store_info:', error);
    return false;
  }
}

//  add categories or sub_categories or suppliers
export async function addCategories_or_subCategories_or_suppliers(tableName, text) {
  const db = await getDB();

  const trimmedText = text.trim();
  const tableExists = ['categories', 'sub_categories', 'suppliers'].includes(tableName)
  if (!trimmedText || !tableExists) return false;


  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO ${tableName} (name) VALUES (?);`,
      [trimmedText]
    );

    return true;
  } catch (error) {
    console.error(`Error inserting into ${tableName}:`, error);
    return false;
  }
}

// get categories or sub_categories or suppliers
export async function getCategories_or_subCategories_or_suppliers(tableName) {
  const db = await getDB();

  const tableExists = ['categories', 'sub_categories', 'suppliers'].includes(tableName);

  if (!tableExists) {
    return [];
  }

  try {
    const rows = await db.getAllAsync(`SELECT * FROM ${tableName} ORDER BY id DESC;`);
    return rows;
  } catch (error) {
    console.error(`Error fetching from ${tableName}:`, error);
    return [];
  }
}

// getLastProductCode
export async function getLastProductCode() {
  const db = await getDB();
  try {
    const result = await db.getFirstAsync(
      'SELECT code FROM products ORDER BY id DESC LIMIT 1;'
    );

    return result ? result.code : 0;
  } catch (error) {
    console.error('Error fetching last product code:', error);
    return 0;
  }
}

//  add or overwrite product by code
export async function saveProductToDatabase(code, productName, supplier, category, subCategory, wholesalePrice, profitMargin, sellingPrice, imageUri) {
  const db = await getDB();

  try {
    await db.runAsync(
      `INSERT INTO products (
        code, 
        name, 
        category, 
        sub_category, 
        supplier, 
        wholesale_price, 
        profit_margin, 
        selling_price, 
        image_uri
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET
        name = excluded.name,
        category = excluded.category,
        sub_category = excluded.sub_category,
        supplier = excluded.supplier,
        wholesale_price = excluded.wholesale_price,
        profit_margin = excluded.profit_margin,
        selling_price = excluded.selling_price,
        image_uri = excluded.image_uri;
      `,
      [
        code,
        productName,
        category,
        subCategory,
        supplier,
        Number(wholesalePrice),
        Number(profitMargin),
        Number(sellingPrice),
        imageUri
      ]
    );

    return true;

  } catch (error) {
    console.error('Error saving product:', error);
    return false;
  }
}


// getProductByCode
export async function getProductByCode(code) {
  const db = await getDB();

  try {
    const result = await db.getFirstAsync(
      'SELECT * FROM products WHERE code = ?;',
      [code]
    );

    return result;
  } catch (error) {
    console.error('Error fetching product:', error);
    return false;
  }
}


// updateProductsQuantities + save stock history
export async function updateProductsQuantities(items, operation, totalQuantity, totalWholesale) {
  const db = await getDB();

  try {
    const productsJSON = JSON.stringify(items);

    await db.withTransactionAsync(async () => {

      for (const item of items) {
        const code = item.code;
        const quantity = Number(item.qty);

        let result;

        if (operation === 'add') {
          result = await db.runAsync(
            `UPDATE products
                         SET quantity = quantity + ?
                         WHERE code = ?;`,
            [quantity, code]
          );

        } else if (operation === 'reduce') {
          result = await db.runAsync(
            `UPDATE products
                         SET quantity = quantity - ?
                         WHERE code = ?;`,
            [quantity, code]
          );

        } else {
          return false
        }
      }

      await db.runAsync(
        `INSERT INTO stock_history
                (operation_type, total_quantity, total_wholesale, products)
                VALUES (?, ?, ?, ?);`,
        [operation, totalQuantity, totalWholesale, productsJSON]
      );

    });

    return true;

  } catch (error) {
    return false;
  }
}

// getstockHistory
export const getStockHistory = async (operationType) => {
  const db = await getDB();
  const rows = await db.getAllAsync(
    'SELECT * FROM stock_history WHERE operation_type = ? ORDER BY id DESC',
    [operationType]
  );
  return rows ?? [];
};


// |^| getProductByCode
// updateProductQuantity for 1 product
export async function updateProductQuantity(code, quantity, operation) {
  const db = await getDB();

  try {
    if (operation === 'add') {
      await db.runAsync(
        `UPDATE products 
         SET quantity = quantity + ? 
         WHERE code = ?;`,
        [quantity, code]
      );
    } else if (operation === 'reduce') {
      await db.runAsync(
        `UPDATE products 
         SET quantity = quantity - ? 
         WHERE code = ? ;`,
        [quantity, code]
      );
    } else {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error updating product quantity:', error);
    return false;
  }
}


// getAllProducts
export async function getAllProducts() {
  const db = await getDB();
  try {
    const result = await db.getAllAsync(
      'SELECT * FROM products ORDER BY id DESC;'
    );

    return result ?? [];
  } catch (error) {
    console.error('Error fetching products:', error);
    return [];
  }
}

// save sales and reduce products quantities
export async function saveSale(name, phone, items, totalQty, discountValue, netprice, netProfit) {
  const db = await getDB();

  try {

    if (!Array.isArray(items) || items.length === 0) {
      return false;
    }

    const productsJSON = JSON.stringify(items);
    const createdAt = new Date().toISOString();

    await db.withTransactionAsync(async () => {
      for (const item of items) {
        const code = item.code;
        const quantity = Number(item.qty);

        await db.runAsync(`UPDATE products SET quantity = quantity - ? WHERE code = ?;`, [quantity, code]);
      }

      await db.runAsync(
        `INSERT INTO sales ( customer_name, customer_phone, total_qty, discount_value, net_price, net_profit, items_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          name.trim(),
          phone.trim(),
          Number(totalQty) || 0,
          Number(discountValue) || 0,
          Number(netprice) || 0,
          Number(netProfit) || 0,
          productsJSON,
          createdAt,
        ]
      );
    });

    return true;
  } catch (error) {
    console.error('Error saving sale:', error);
    return false;
  }
}

// save return and reduce products quantities
export async function saveReturn(name, phone, items, totalQty, discountValue, netprice, netProfit) {
  const db = await getDB();

  try {

    if (!Array.isArray(items) || items.length === 0) {
      return false;
    }

    const productsJSON = JSON.stringify(items);
    const createdAt = new Date().toISOString();

    await db.withTransactionAsync(async () => {
      for (const item of items) {
        const code = item.code;
        const quantity = Number(item.qty);

        await db.runAsync(`UPDATE products SET quantity = quantity + ? WHERE code = ?;`, [quantity, code]);
      }

      await db.runAsync(
        `INSERT INTO returns ( customer_name, customer_phone, total_qty, discount_value, net_price, net_profit, items_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          name.trim(),
          phone.trim(),
          Number(totalQty) || 0,
          Number(discountValue) || 0,
          Number(netprice) || 0,
          Number(netProfit) || 0,
          productsJSON,
          createdAt,
        ]
      );
    });

    return true;
  } catch (error) {
    console.error('Error saving return:', error);
    return false;
  }
}


// getSalesOrReturnRows
export const getSalesOrReturnRows = async (operationType) => {
  const db = await getDB();

  if (operationType == 'sales') {

    const rows = await db.getAllAsync('SELECT * FROM sales ORDER BY id DESC');
    return rows

  } else if (operationType == 'returns') {

    const rows = await db.getAllAsync('SELECT * FROM returns ORDER BY id DESC');
    return rows

  } else {

    return [];
  }
};

//  getDailySalesDate
export async function getDailySalesDate() {
  const db = await getDB();
  try {
    const row = await db.getFirstAsync(
      'SELECT created_at FROM dailySalesDate WHERE id = ?;',
      [0]
    );
    return row ? row.created_at : null;
  } catch (error) {
    console.error('Error fetching daily sales date:', error);
    return [];
  }
}

//  stert new daily sales date
export async function openNewSalesDate() {
  const newDate = new Date().toISOString();
  const db = await getDB();

  await db.runAsync(
    `INSERT INTO dailySalesDate (id, created_at)
     VALUES (?, ?)
     ON CONFLICT(id) DO UPDATE SET created_at = excluded.created_at;`,
    [0, newDate]
  );

  return newDate;
}
// get sum sales
export async function getSumSales(startDate, endDate = null) {
  const db = await getDB();

  const whereClause = endDate
    ? `WHERE datetime(created_at) >= datetime(?) AND datetime(created_at) <= datetime(?)`
    : `WHERE datetime(created_at) >= datetime(?)`;

  const params = endDate ? [startDate, endDate] : [startDate];

  const row = await db.getFirstAsync(
    `SELECT
       COALESCE(SUM(discount_value), 0) AS totalSalesDiscounts,
       COALESCE(SUM(net_price), 0) AS totalSales,
       COALESCE(SUM(net_profit), 0) AS totalSalesProfit
     FROM sales
     ${whereClause};`,
    params
  );

  return {
    totalSalesDiscounts: row?.totalSalesDiscounts ?? 0,
    totalSales: row?.totalSales ?? 0,
    totalSalesProfit: row?.totalSalesProfit ?? 0,
  };
}

// get sum returns
export async function getSumReturns(startDate, endDate = null) {
  const db = await getDB();

  const whereClause = endDate
    ? `WHERE datetime(created_at) >= datetime(?) AND datetime(created_at) <= datetime(?)`
    : `WHERE datetime(created_at) >= datetime(?)`;

  const params = endDate ? [startDate, endDate] : [startDate];

  const row = await db.getFirstAsync(
    `SELECT
       COALESCE(SUM(discount_value), 0) AS totalReturnsDiscounts,
       COALESCE(SUM(net_price), 0) AS totalReturns,
       COALESCE(SUM(net_profit), 0) AS totalReturnsProfit
     FROM returns
     ${whereClause};`,
    params
  );

  return {
    totalReturnsDiscounts: row?.totalReturnsDiscounts ?? 0,
    totalReturns: row?.totalReturns ?? 0,
    totalReturnsProfit: row?.totalReturnsProfit ?? 0,
  };
}
//  reset database
export async function resetDatabase() {
  const db = await getDB();

  await db.execAsync(`
   PRAGMA foreign_keys = OFF; 

    DROP TABLE IF EXISTS returns;
    DROP TABLE IF EXISTS sales;
    DROP TABLE IF EXISTS stock_history;
    DROP TABLE IF EXISTS products;
    DROP TABLE IF EXISTS suppliers;
    DROP TABLE IF EXISTS sub_categories;
    DROP TABLE IF EXISTS categories;

    PRAGMA foreign_keys = ON;
  `);

  await initDatabase();
}

// get inventory profit summary
export const getInventoryProfitSummary = async () => {
  const db = await getDB();

    const query = `
        SELECT 
            COUNT(*) AS total_products,
            COALESCE(SUM(quantity), 0) AS total_units,
            COALESCE(SUM(wholesale_price * quantity), 0) AS total_cost_value,
            COALESCE(SUM(selling_price * quantity), 0) AS total_sell_value,
            COALESCE(SUM((selling_price - wholesale_price) * quantity), 0) AS expected_profit
        FROM products
;
    `;
    const result = await db.getFirstAsync(query);
    return result;
};