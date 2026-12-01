import { Op } from "sequelize";
import OrderItem from "../Models/OrderItems.js";
import Remain from "../Models/Remain.js";

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/*
 * Build a createdAt filter from optional "YYYY-MM-DD" strings.
 */
export const buildDateRange = (fromDate, toDate) => {
  if (!fromDate && !toDate) return null;
  const range = {};
  if (fromDate) range[Op.gte] = new Date(`${fromDate}T00:00:00`);
  if (toDate) range[Op.lte] = new Date(`${toDate}T23:59:59.999`);
  return range;
};

/*
 * Get unpaid (or partially paid) orders of a customer, oldest first (FIFO).
 * Optional filters:
 *   fromDate / toDate  -> only orders created in that date range
 *   orderIds           -> only these specific orders
 */
export const getUnpaidOrders = async (
  customerId,
  { fromDate, toDate, orderIds } = {},
  transaction
) => {
  const remain = await Remain.findOne({ where: { customerId }, transaction });
  const allIds = remain?.orderId || [];
  if (!allIds.length) return [];

  let ids = allIds;
  if (Array.isArray(orderIds) && orderIds.length) {
    const wanted = new Set(orderIds.map(Number));
    ids = allIds.filter((id) => wanted.has(Number(id)));
    if (!ids.length) return [];
  }

  const where = { id: ids };
  const dateRange = buildDateRange(fromDate, toDate);
  if (dateRange) where.createdAt = dateRange;

  const items = await OrderItem.findAll({
    where,
    order: [
      ["createdAt", "ASC"],
      ["id", "ASC"],
    ],
    transaction,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  });

  return items
    .map((item) => {
      const money = round2(item.money);
      const receipt = round2(item.receipt);
      return {
        id: item.id,
        size: item.size,
        qnty: item.qnty,
        fileName: item.fileName,
        invoiceNumber: item.invoiceNumber,
        createdAt: item.createdAt,
        money,
        receipt,
        remaining: round2(money - receipt),
      };
    })
    .filter((item) => item.remaining > 0.009);
};

/*
 * Pay the given unpaid orders FIFO with `amount`.
 * Returns { paymentDetails, used, leftover }.
 */
export const distributeToOrders = async (unpaidOrders, amount, transaction) => {
  let left = round2(amount);
  const paymentDetails = [];

  for (const item of unpaidOrders) {
    if (left <= 0) break;
    const payNow = round2(Math.min(item.remaining, left));
    if (payNow <= 0) continue;

    const newReceipt = round2(item.receipt + payNow);
    await OrderItem.update(
      { receipt: newReceipt },
      { where: { id: item.id }, transaction }
    );

    paymentDetails.push({
      orderId: item.id,
      paid: payNow,
      previousReceipt: item.receipt,
      newReceipt,
      remaining: round2(item.money - newReceipt),
    });

    left = round2(left - payNow);
  }

  return {
    paymentDetails,
    used: round2(amount - left),
    leftover: left,
  };
};

/*
 * Reverse a list of paymentDetails (used when deleting a receipt / credit payment).
 */
export const reversePayments = async (paymentDetails = [], transaction) => {
  for (const payment of paymentDetails) {
    const orderItem = await OrderItem.findByPk(payment.orderId, { transaction });
    if (!orderItem) continue;
    const paid = Number(payment.paid || payment.additionalPaid || 0);
    const newReceipt = Math.max(0, round2(Number(orderItem.receipt || 0) - paid));
    await OrderItem.update(
      { receipt: newReceipt },
      { where: { id: payment.orderId }, transaction }
    );
  }
};

/*
 * Rebuild remainOrders / receiptOrders of a customer from the real
 * OrderItem values. Uses static update so the Remain merge hook is skipped.
 */
export const recalcRemain = async (customerId, transaction) => {
  const remain = await Remain.findOne({ where: { customerId }, transaction });
  if (!remain) return null;
  const allIds = remain.orderId || [];
  if (!allIds.length) return remain;

  const items = await OrderItem.findAll({
    where: { id: allIds },
    attributes: ["id", "money", "receipt"],
    transaction,
  });

  const remainOrders = [];
  const receiptOrders = [];
  items.forEach((item) => {
    const left = round2(Number(item.money || 0) - Number(item.receipt || 0));
    if (left > 0.009) remainOrders.push(item.id);
    else receiptOrders.push(item.id);
  });

  await Remain.update(
    { remainOrders, receiptOrders },
    { where: { customerId }, transaction }
  );

  return { remainOrders, receiptOrders };
};

export const parseDetails = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
