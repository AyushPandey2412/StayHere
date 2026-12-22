# PostgreSQL practice database

`practice_db` is separate from the Airbnb application's `airbnb_clone` database. The records are synthetic, with realistic names, cities, prices, dates, order statuses, and payment methods. They are safe for SQL practice and are not real customer transactions.

## Connect

In pgAdmin, connect to your local PostgreSQL server and select `practice_db`. Or use the installed terminal client:

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h localhost -U postgres -d practice_db
```

Enter your local PostgreSQL password when prompted. Then try `\dt` to list tables and `\d orders` to inspect a table.

## Tables

| Table | Rows | Relationship |
| --- | ---: | --- |
| `customers` | 6,000 | One customer can have many orders |
| `products` | 6,000 | One product can appear in many order items |
| `orders` | 15,000 | Each order belongs to a customer |
| `order_items` | 30,000 | Two items per order, each linked to a product |
| `payments` | 15,000 | One payment per order |

Run `npm run db:practice` from the project root to create the database and seed any missing rows. Rerunning it does not duplicate the seed data. The definitions and data generator are in `backend/sql/practice.sql`.

## First queries

```sql
SELECT * FROM products LIMIT 10;

SELECT category, count(*) AS product_count, round(avg(price), 2) AS average_price
FROM products
GROUP BY category
ORDER BY product_count DESC;

SELECT o.id, c.full_name, o.ordered_at, o.status, o.total_amount
FROM orders o
JOIN customers c ON c.id = o.customer_id
ORDER BY o.ordered_at DESC
LIMIT 20;

SELECT p.name, sum(oi.quantity) AS units_sold
FROM order_items oi
JOIN products p ON p.id = oi.product_id
JOIN orders o ON o.id = oi.order_id
WHERE o.status <> 'cancelled'
GROUP BY p.id, p.name
ORDER BY units_sold DESC
LIMIT 10;
```

Practice next: find customers with no orders, monthly revenue excluding cancelled orders, the top city by sales, and products that have never been ordered. Use `EXPLAIN ANALYZE` to see how PostgreSQL executes a query.

If you later want an actual public dataset, import it into another database or schema so this generated practice set stays repeatable. Real transaction data requires a dataset source and its terms of use.
