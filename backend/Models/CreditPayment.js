import { DataTypes } from "sequelize";
import sequelize from "../dbconnection.js";
import Customer from "./Customers.js";

/*
 * A CreditPayment is created when orders are paid from the customer's
 * stored credit (not from new cash). It is kept separate from Receipt so
 * cash reports are not counted twice.
 */
const CreditPayment = sequelize.define(
  "creditPayment",
  {
    customer: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: Customer, key: "id" },
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: { min: 0 },
    },
    // JSON string: [{ orderId, paid, previousReceipt, newReceipt, remaining }]
    paymentDetails: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    indexes: [{ fields: ["customer"] }],
  }
);

CreditPayment.belongsTo(Customer, { foreignKey: "customer", targetKey: "id" });
Customer.hasMany(CreditPayment, { foreignKey: "customer", sourceKey: "id" });

export default CreditPayment;
