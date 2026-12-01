import { DataTypes } from "sequelize";
import sequelize from "../dbconnection.js";

/*
 * The app runs sequelize.sync({ alter: false }), which creates missing tables
 * but never adds new columns to existing tables. This adds the columns needed
 * for the credit / date-selection features if they don't exist yet.
 * Safe to run on every start.
 */
const REQUIRED_COLUMNS = [
  {
    table: "Customers",
    column: "credit",
    spec: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
  },
  {
    table: "receipts",
    column: "paymentDetails",
    spec: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    table: "receipts",
    column: "remainingAmount",
    spec: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
  },
];

export default async function ensureColumns() {
  const qi = sequelize.getQueryInterface();
  for (const { table, column, spec } of REQUIRED_COLUMNS) {
    try {
      const desc = await qi.describeTable(table);
      if (!desc[column]) {
        await qi.addColumn(table, column, spec);
        console.log(`✅ Added column ${table}.${column}`);
      }
    } catch (err) {
      console.error(`⚠️ Could not ensure column ${table}.${column}:`, err.message);
    }
  }
}
