import OrderItem from "../Models/OrderItems.js";
import Customer from "../Models/Customers.js";
import { Op } from "sequelize";
import Receipt from "../Models/Receipt.js";
import CreditPayment from "../Models/CreditPayment.js";
import sequelize from "../dbconnection.js";
import Remain from "../Models/Remain.js";
import {
  round2,
  getUnpaidOrders,
  distributeToOrders,
  reversePayments,
  recalcRemain,
  parseDetails,
} from "../utils/paymentDistributor.js";

/* =====================================================
   CREATE RECEIPT
   - Pays unpaid orders FIFO (oldest first)
   - Optional fromDate / toDate: only orders in that date range are paid
   - Optional orderIds: only the selected orders are paid
   - Whatever is left over (or the full amount when the customer has no
     unpaid orders) is added to the customer's CREDIT
   - Optional asCredit=true: put the full amount into credit, pay nothing
===================================================== */
export const createReceipt = async (req, res) => {
  const {
    customer,
    amount,
    calculated,
    description,
    fromDate,
    toDate,
    orderIds,
    asCredit,
  } = req.body;

  if (!customer || !amount) {
    return res.status(400).json({
      message: "customer and amount are required",
    });
  }

  const payAmount = round2(amount);
  if (!(payAmount > 0)) {
    return res.status(400).json({ message: "amount must be greater than 0" });
  }

  const transaction = await sequelize.transaction();

  try {
    const customerRecord = await Customer.findByPk(customer, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!customerRecord) {
      await transaction.rollback();
      return res.status(404).json({ message: "Customer not found" });
    }

    let paymentDetails = [];
    let leftover = payAmount;

    if (!asCredit) {
      const unpaid = await getUnpaidOrders(
        customer,
        { fromDate, toDate, orderIds },
        transaction
      );
      const result = await distributeToOrders(unpaid, payAmount, transaction);
      paymentDetails = result.paymentDetails;
      leftover = result.leftover;
    }

    // Rebuild remainOrders / receiptOrders
    const remainState = await recalcRemain(customer, transaction);

    // Leftover goes to customer credit
    const previousCredit = round2(customerRecord.credit);
    const newCredit = round2(previousCredit + leftover);
    if (leftover > 0) {
      await Customer.update(
        { credit: newCredit },
        { where: { id: customer }, transaction }
      );
    }

    const receiptData = {
      customer,
      amount: payAmount,
      paymentDetails: JSON.stringify(paymentDetails),
      remainingAmount: leftover > 0 ? leftover : 0,
      description: description || null,
    };
    if (calculated !== undefined) {
      receiptData.calculated = Boolean(calculated);
    }

    const receiptRecord = await Receipt.create(receiptData, { transaction });

    await transaction.commit();

    return res.status(201).json({
      message:
        leftover > 0
          ? paymentDetails.length
            ? "Receipt created; extra amount added to customer credit"
            : "Receipt created; full amount added to customer credit"
          : "Receipt created successfully",
      receipt: receiptRecord,
      paymentDetails,
      distributedAmount: round2(payAmount - leftover),
      remainingAmount: leftover,
      creditAdded: leftover,
      customerCredit: newCredit,
      fullyPaidOrderIds: paymentDetails
        .filter((p) => p.remaining <= 0.009)
        .map((p) => p.orderId),
      remainOrders: remainState?.remainOrders || [],
      receiptOrders: remainState?.receiptOrders || [],
    });
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

/* =====================================================
   GET UNPAID ORDERS OF A CUSTOMER (for selecting orders by date)
   GET /receipts/unpaid-orders/:customerId?fromDate=&toDate=
===================================================== */
export const getUnpaidOrdersForCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { fromDate, toDate } = req.query;

    const customer = await Customer.findByPk(customerId, {
      attributes: ["id", "fullname", "phoneNumber", "credit"],
    });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    const orders = await getUnpaidOrders(customerId, { fromDate, toDate });
    const totalRemaining = round2(orders.reduce((s, o) => s + o.remaining, 0));

    res.json({
      success: true,
      customer,
      credit: round2(customer.credit),
      orders,
      count: orders.length,
      totalRemaining,
      filters: { fromDate: fromDate || null, toDate: toDate || null },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching unpaid orders",
      error: error.message,
    });
  }
};

/* =====================================================
   ALL CUSTOMERS WITH BALANCE (remaining debt + credit)
   GET /receipts/customers-balance
===================================================== */
export const getCustomersBalance = async (req, res) => {
  try {
    const customers = await Customer.findAll({
      attributes: ["id", "fullname", "phoneNumber", "isActive", "credit"],
      order: [["fullname", "ASC"]],
    });
    const remains = await Remain.findAll();

    const allOrderIds = remains.flatMap((r) => r.orderId || []);
    const items = allOrderIds.length
      ? await OrderItem.findAll({
          where: { id: allOrderIds },
          attributes: ["id", "money", "receipt"],
        })
      : [];
    const itemMap = new Map(items.map((i) => [i.id, i]));

    const remainingByCustomer = {};
    remains.forEach((r) => {
      let total = 0;
      (r.orderId || []).forEach((id) => {
        const it = itemMap.get(id);
        if (it) total += Number(it.money || 0) - Number(it.receipt || 0);
      });
      remainingByCustomer[r.customerId] =
        (remainingByCustomer[r.customerId] || 0) + total;
    });

    let grandTotalRemaining = 0;
    let grandTotalCredit = 0;
    const result = customers.map((c) => {
      const remainingMoney = Math.max(0, round2(remainingByCustomer[c.id] || 0));
      const credit = round2(c.credit);
      grandTotalRemaining += remainingMoney;
      grandTotalCredit += credit;
      return {
        customer: {
          id: c.id,
          fullname: c.fullname,
          phoneNumber: c.phoneNumber,
          isActive: c.isActive,
        },
        remainingMoney,
        credit,
      };
    });

    res.json({
      success: true,
      customers: result,
      grandTotalRemaining: round2(grandTotalRemaining),
      grandTotalCredit: round2(grandTotalCredit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching customer balances",
      error: error.message,
    });
  }
};

/* =====================================================
   PAY ORDERS FROM CUSTOMER CREDIT (manual)
   POST /receipts/pay-from-credit
   body: { customer, amount?, fromDate?, toDate?, orderIds?, description? }
   amount omitted -> use as much credit as needed
===================================================== */
export const payFromCredit = async (req, res) => {
  const { customer, amount, fromDate, toDate, orderIds, description } = req.body;

  if (!customer) {
    return res.status(400).json({ message: "customer is required" });
  }

  const transaction = await sequelize.transaction();
  try {
    const customerRecord = await Customer.findByPk(customer, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!customerRecord) {
      await transaction.rollback();
      return res.status(404).json({ message: "Customer not found" });
    }

    const credit = round2(customerRecord.credit);
    if (credit <= 0) {
      await transaction.rollback();
      return res.status(400).json({ message: "Customer has no credit" });
    }

    let useAmount = credit;
    if (amount !== undefined && amount !== null && amount !== "") {
      useAmount = round2(amount);
      if (!(useAmount > 0)) {
        await transaction.rollback();
        return res.status(400).json({ message: "amount must be greater than 0" });
      }
      if (useAmount > credit + 0.009) {
        await transaction.rollback();
        return res.status(400).json({
          message: `Amount (${useAmount}) is more than customer credit (${credit})`,
        });
      }
    }

    const unpaid = await getUnpaidOrders(
      customer,
      { fromDate, toDate, orderIds },
      transaction
    );
    if (!unpaid.length) {
      await transaction.rollback();
      return res.status(400).json({
        message: "No unpaid orders found for the selected filters",
      });
    }

    const { paymentDetails, used } = await distributeToOrders(
      unpaid,
      useAmount,
      transaction
    );

    if (used <= 0) {
      await transaction.rollback();
      return res.status(400).json({ message: "Nothing was paid" });
    }

    const newCredit = round2(credit - used);
    await Customer.update(
      { credit: newCredit },
      { where: { id: customer }, transaction }
    );

    const remainState = await recalcRemain(customer, transaction);

    const creditPayment = await CreditPayment.create(
      {
        customer,
        amount: used,
        paymentDetails: JSON.stringify(paymentDetails),
        description: description || null,
      },
      { transaction }
    );

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: "Orders paid from customer credit",
      creditPayment,
      paymentDetails,
      usedAmount: used,
      previousCredit: credit,
      customerCredit: newCredit,
      remainOrders: remainState?.remainOrders || [],
      receiptOrders: remainState?.receiptOrders || [],
    });
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error paying from credit",
      error: error.message,
    });
  }
};

/* =====================================================
   CUSTOMER CREDIT INFO + HISTORY
   GET /receipts/credit/:customerId
===================================================== */
export const getCustomerCredit = async (req, res) => {
  try {
    const { customerId } = req.params;
    const customer = await Customer.findByPk(customerId, {
      attributes: ["id", "fullname", "phoneNumber", "credit"],
    });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    const creditIn = await Receipt.findAll({
      where: { customer: customerId, remainingAmount: { [Op.gt]: 0 } },
      order: [["createdAt", "DESC"]],
    });
    const creditOut = await CreditPayment.findAll({
      where: { customer: customerId },
      order: [["createdAt", "DESC"]],
    });

    res.json({
      success: true,
      customer,
      credit: round2(customer.credit),
      creditAdded: creditIn.map((r) => ({
        receiptId: r.id,
        amount: round2(r.remainingAmount),
        receiptAmount: round2(r.amount),
        description: r.description,
        createdAt: r.createdAt,
      })),
      creditUsed: creditOut.map((p) => ({
        id: p.id,
        amount: round2(p.amount),
        description: p.description,
        createdAt: p.createdAt,
        paymentDetails: parseDetails(p.paymentDetails),
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching customer credit",
      error: error.message,
    });
  }
};

/* =====================================================
   LIST CREDIT PAYMENTS
   GET /receipts/credit-payments?customerId=&page=&limit=
===================================================== */
export const getCreditPayments = async (req, res) => {
  try {
    const { customerId, page = 1, limit = 20 } = req.query;
    const where = {};
    if (customerId) where.customer = customerId;

    const pageNumber = parseInt(page);
    const pageLimit = parseInt(limit);

    const { rows, count } = await CreditPayment.findAndCountAll({
      where,
      include: [{ model: Customer, attributes: ["id", "fullname", "phoneNumber"] }],
      order: [["createdAt", "DESC"]],
      limit: pageLimit,
      offset: (pageNumber - 1) * pageLimit,
    });

    res.json({
      success: true,
      page: pageNumber,
      totalRecords: count,
      totalPages: Math.ceil(count / pageLimit),
      data: rows.map((r) => ({
        ...r.toJSON(),
        paymentDetails: parseDetails(r.paymentDetails),
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching credit payments",
      error: error.message,
    });
  }
};

/* =====================================================
   DELETE CREDIT PAYMENT (reverse it, give credit back)
   DELETE /receipts/credit-payments/:id
===================================================== */
export const deleteCreditPayment = async (req, res) => {
  const { id } = req.params;
  const transaction = await sequelize.transaction();
  try {
    const payment = await CreditPayment.findByPk(id, { transaction });
    if (!payment) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Credit payment not found" });
    }

    const details = parseDetails(payment.paymentDetails);
    await reversePayments(details, transaction);

    const customer = await Customer.findByPk(payment.customer, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const newCredit = round2(Number(customer?.credit || 0) + Number(payment.amount));
    await Customer.update(
      { credit: newCredit },
      { where: { id: payment.customer }, transaction }
    );

    await recalcRemain(payment.customer, transaction);
    await payment.destroy({ transaction });
    await transaction.commit();

    res.json({
      success: true,
      message: "Credit payment reversed; amount returned to customer credit",
      customerCredit: newCredit,
    });
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error deleting credit payment",
      error: error.message,
    });
  }
};

/* =====================================================
   GET RECEIPTS BY DATE RANGE
===================================================== */
export const getReceiptsByDateRange = async (req, res) => {
  const { from, to, customerId } = req.query;

  if (!from || !to) {
    return res.status(400).json({
      success: false,
      message: "from and to dates are required",
    });
  }

  try {
    // Convert to full day range
    const startDate = new Date(`${from}T00:00:00`);
    const endDate = new Date(`${to}T23:59:59`);

    // Build where clause
    const whereClause = {
      createdAt: {
        [Op.between]: [startDate, endDate],
      },
    };

    // Add customer filter if provided
    if (customerId) {
      whereClause.customer = customerId;
    }

    const receipts = await Receipt.findAll({
      where: whereClause,
      include: [
        {
          model: Customer,
          as: "Customer", // ⚠️ MUST match your association alias
          attributes: ["id", "fullname", "phoneNumber"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    // Calculate totals
    const totalAmount = receipts.reduce(
      (sum, r) => sum + parseFloat(r.amount || 0),
      0
    );

    const totalDistributed = receipts.reduce(
      (sum, r) =>
        sum +
        (parseFloat(r.amount || 0) -
          parseFloat(r.remainingAmount || 0)),
      0
    );

    const totalRemaining = receipts.reduce(
      (sum, r) => sum + parseFloat(r.remainingAmount || 0),
      0
    );

    return res.status(200).json({
      success: true,
      message: "Receipts fetched successfully",
      data: {
        receipts,
        totalCount: receipts.length,
        totalAmount,
        totalDistributed,
        totalRemaining,
        filters: {
          from,
          to,
          customerId: customerId || null,
        },
      },
    });

  } catch (error) {
    console.error("Error in getReceiptsByDateRange:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching receipts",
      error: error.message,
    });
  }
};

/* =====================================================
   GET ALL RECEIPTS (from Receipt table)
===================================================== */
export const getAllReceipts = async (req, res) => {
  try {
    const {
      customerId,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      calculated,
      searchDescription, // Added search by description
      page = 1,
      limit = 20
    } = req.query;

    const where = {};

    if (customerId) where.customer = customerId;

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) where.createdAt[Op.lte] = new Date(endDate);
    }

    if (minAmount || maxAmount) {
      where.amount = {};
      if (minAmount) where.amount[Op.gte] = parseFloat(minAmount);
      if (maxAmount) where.amount[Op.lte] = parseFloat(maxAmount);
    }

    if (calculated !== undefined) {
      where.calculated = calculated === "true";
    }

    // Add description search
    if (searchDescription) {
      where.description = {
        [Op.like]: `%${searchDescription}%`
      };
    }

    const pageNumber = parseInt(page);
    const pageLimit = parseInt(limit);
    const offset = (pageNumber - 1) * pageLimit;

    const { rows: receipts, count } = await Receipt.findAndCountAll({
      where,
      include: [
        {
          model: Customer,
          attributes: ["id", "fullname", "phoneNumber", "isActive"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageLimit,
      offset: offset,
    });

    const totalAmount = receipts.reduce(
      (sum, receipt) => sum + parseFloat(receipt.amount || 0),
      0
    );

    const calculatedTotal = receipts
      .filter((r) => r.calculated)
      .reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);

    const manualTotal = receipts
      .filter((r) => !r.calculated)
      .reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);

    res.json({
      success: true,
      page: pageNumber,
      limit: pageLimit,
      totalRecords: count,
      totalPages: Math.ceil(count / pageLimit),

      totalAmount,
      calculatedTotal,
      manualTotal,

      summary: {
        totalReceipts: count,
        calculatedReceipts: receipts.filter((r) => r.calculated).length,
        manualReceipts: receipts.filter((r) => !r.calculated).length,
      },

      data: receipts,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching receipts",
      error: error.message,
    });
  }
};

/* =====================================================
   GET RECEIPT BY ID (from Receipt table)
===================================================== */
export const getReceiptById = async (req, res) => {
  try {
    const receipt = await Receipt.findByPk(req.params.id, {
      include: [{
        model: Customer,
        attributes: ["id", "fullname", "phoneNumber", "isActive"],
      }],
    });

    if (!receipt) {
      return res.status(404).json({
        success: false,
        message: "Receipt not found",
      });
    }

    res.json({
      success: true,
      data: receipt,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching receipt",
      error: error.message,
    });
  }
};

/* =====================================================
   UPDATE RECEIPT (with payment redistribution)
   Increasing the amount pays more unpaid orders (FIFO, optional
   fromDate / toDate / orderIds); the rest goes to customer credit.
===================================================== */
export const updateReceipt = async (req, res) => {
  const { id } = req.params;
  const { amount, calculated, description, fromDate, toDate, orderIds } = req.body;

  if (!amount && calculated === undefined && description === undefined) {
    return res.status(400).json({
      message: "At least amount, calculated, or description field must be provided",
    });
  }

  const transaction = await sequelize.transaction();

  try {
    const receipt = await Receipt.findByPk(id, { transaction });
    if (!receipt) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Receipt not found",
      });
    }

    const updateData = {};
    if (description !== undefined) updateData.description = description;
    if (calculated !== undefined) updateData.calculated = Boolean(calculated);

    if (amount !== undefined && amount !== null && amount !== "") {
      const newAmount = round2(amount);
      const oldAmount = round2(receipt.amount);
      const amountDifference = round2(newAmount - oldAmount);

      if (amountDifference < 0) {
        await transaction.rollback();
        return res.status(400).json({
          message: "Reducing receipt amount is not supported. Please delete the receipt and create a new one.",
        });
      }

      if (amountDifference > 0) {
        const customerId = receipt.customer;
        const customer = await Customer.findByPk(customerId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        const unpaid = await getUnpaidOrders(
          customerId,
          { fromDate, toDate, orderIds },
          transaction
        );
        const { paymentDetails, leftover } = await distributeToOrders(
          unpaid,
          amountDifference,
          transaction
        );

        if (leftover > 0) {
          await Customer.update(
            { credit: round2(Number(customer?.credit || 0) + leftover) },
            { where: { id: customerId }, transaction }
          );
        }

        await recalcRemain(customerId, transaction);

        updateData.amount = newAmount;
        updateData.paymentDetails = JSON.stringify([
          ...parseDetails(receipt.paymentDetails),
          ...paymentDetails,
        ]);
        updateData.remainingAmount = round2(Number(receipt.remainingAmount || 0) + leftover);
      }
    }

    await receipt.update(updateData, { transaction });
    await transaction.commit();

    return res.json({
      success: true,
      message: "Receipt updated successfully",
      data: receipt,
    });
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error updating receipt",
      error: error.message,
    });
  }
};

/* =====================================================
   BULK UPDATE CALCULATED FIELD
===================================================== */
export const bulkUpdateCalculated = async (req, res) => {
  try {
    const { ids, calculated } = req.body;

    if (!Array.isArray(ids) || ids.length === 0 || calculated === undefined) {
      return res.status(400).json({
        success: false,
        message: "ids array and calculated flag are required",
      });
    }

    const [affectedCount] = await Receipt.update(
      { calculated: Boolean(calculated) },
      {
        where: {
          id: ids
        }
      }
    );

    res.json({
      success: true,
      message: `Successfully updated ${affectedCount} receipt(s)`,
      affectedCount,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error bulk updating receipts",
      error: error.message,
    });
  }
};

/* =====================================================
   BULK UPDATE DESCRIPTION
===================================================== */
export const bulkUpdateDescription = async (req, res) => {
  try {
    const { ids, description } = req.body;

    if (!Array.isArray(ids) || ids.length === 0 || description === undefined) {
      return res.status(400).json({
        success: false,
        message: "ids array and description are required",
      });
    }

    const [affectedCount] = await Receipt.update(
      { description },
      {
        where: {
          id: ids
        }
      }
    );

    res.json({
      success: true,
      message: `Successfully updated description for ${affectedCount} receipt(s)`,
      affectedCount,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error bulk updating descriptions",
      error: error.message,
    });
  }
};

/* =====================================================
   GET RECEIPTS BY CUSTOMER
===================================================== */
export const getReceiptsByCustomer = async (req, res) => {
  try {
    const customerId = req.params.customerId;
    const { calculated } = req.query;

    // Check if customer exists
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Build where clause
    const where = { customer: customerId };
    if (calculated !== undefined) {
      where.calculated = calculated === 'true';
    }

    // Get receipts for this customer
    const receipts = await Receipt.findAll({
      where,
      order: [["createdAt", "DESC"]],
    });

    // Get all order items for this customer to calculate statistics
    const remain = await Remain.findOne({
      where: { customerId },
    });

    let totalOrderAmount = 0;
    let totalPaid = 0;
    let unpaidOrders = [];

    if (remain && remain.orderId && remain.orderId.length > 0) {
      const orderItems = await OrderItem.findAll({
        where: { id: remain.orderId },
      });

      orderItems.forEach(item => {
        const money = parseFloat(item.money || 0);
        const receipt = parseFloat(item.receipt || 0);
        totalOrderAmount += money;
        totalPaid += receipt;

        if (receipt < money) {
          unpaidOrders.push({
            id: item.id,
            size: item.size,
            money: money,
            paid: receipt,
            remaining: money - receipt,
          });
        }
      });
    }

    const totalReceiptAmount = receipts.reduce((sum, receipt) =>
      sum + parseFloat(receipt.amount || 0), 0
    );

    const calculatedTotal = receipts.filter(r => r.calculated).reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );
    const manualTotal = receipts.filter(r => !r.calculated).reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );

    res.json({
      success: true,
      customer: {
        id: customer.id,
        fullname: customer.fullname,
        phoneNumber: customer.phoneNumber,
        isActive: customer.isActive,
        credit: round2(customer.credit),
      },
      statistics: {
        totalReceipts: receipts.length,
        calculatedReceipts: receipts.filter(r => r.calculated).length,
        manualReceipts: receipts.filter(r => !r.calculated).length,
        totalReceiptAmount,
        calculatedTotal,
        manualTotal,
        totalOrderAmount,
        totalPaid,
        remainingAmount: totalOrderAmount - totalPaid,
        unpaidOrdersCount: unpaidOrders.length,
      },
      unpaidOrders,
      receipts: receipts,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching customer receipts",
      error: error.message,
    });
  }
};

/* =====================================================
   DELETE RECEIPT (reverse order payments + remove added credit)
===================================================== */
export const deleteReceipt = async (req, res) => {
  const { id } = req.params;

  const transaction = await sequelize.transaction();

  try {
    const receipt = await Receipt.findByPk(id, { transaction });
    if (!receipt) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Receipt not found",
      });
    }

    const customerId = receipt.customer;
    const paymentDetails = parseDetails(receipt.paymentDetails);
    const creditAdded = round2(receipt.remainingAmount);

    // Take back the credit this receipt added
    if (creditAdded > 0) {
      const customer = await Customer.findByPk(customerId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const currentCredit = round2(customer?.credit);
      if (currentCredit + 0.009 < creditAdded) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `This receipt added ${creditAdded} to customer credit, but only ${currentCredit} credit is left (the rest was already used). Delete the related credit payments first.`,
        });
      }
      await Customer.update(
        { credit: round2(currentCredit - creditAdded) },
        { where: { id: customerId }, transaction }
      );
    }

    // Reverse order payments
    await reversePayments(paymentDetails, transaction);
    await recalcRemain(customerId, transaction);

    await receipt.destroy({ transaction });
    await transaction.commit();

    return res.json({
      success: true,
      message: "Receipt deleted and payments reversed successfully",
      deletedReceipt: receipt,
      details: {
        receiptId: receipt.id,
        amount: receipt.amount,
        calculated: receipt.calculated,
        description: receipt.description,
        customerId,
        ordersAffected: paymentDetails.length,
        creditRemoved: creditAdded,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error deleting receipt",
      error: error.message,
    });
  }
};

/* =====================================================
   RECEIPT STATISTICS
===================================================== */
export const getReceiptStatistics = async (req, res) => {
  try {
    const { startDate, endDate, calculated } = req.query;

    const where = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) where.createdAt[Op.lte] = new Date(endDate);
    }

    if (calculated !== undefined) {
      where.calculated = calculated === 'true';
    }

    // Get all receipts
    const receipts = await Receipt.findAll({ where });

    // Get all customers for breakdown
    const customers = await Customer.findAll({
      include: [{
        model: Receipt,
        required: false,
        where: calculated !== undefined ? { calculated: calculated === 'true' } : undefined,
      }],
    });

    // Calculate statistics
    const totalReceipts = receipts.length;
    const totalAmount = receipts.reduce((sum, receipt) =>
      sum + parseFloat(receipt.amount || 0), 0
    );
    const averageAmount = totalReceipts > 0 ? totalAmount / totalReceipts : 0;

    const calculatedReceipts = receipts.filter(r => r.calculated);
    const manualReceipts = receipts.filter(r => !r.calculated);

    const calculatedTotal = calculatedReceipts.reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );
    const manualTotal = manualReceipts.reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );

    // Group by customer
    const customerStats = [];
    for (const customer of customers) {
      const customerReceipts = receipts.filter(r => r.customer === customer.id);
      const customerTotal = customerReceipts.reduce((sum, receipt) =>
        sum + parseFloat(receipt.amount || 0), 0
      );

      // Get customer's unpaid amount from orders
      let unpaidAmount = 0;
      const remain = await Remain.findOne({
        where: { customerId: customer.id },
      });

      if (remain && remain.orderId && remain.orderId.length > 0) {
        const orderItems = await OrderItem.findAll({
          where: { id: remain.orderId },
        });

        orderItems.forEach(item => {
          const money = parseFloat(item.money || 0);
          const receipt = parseFloat(item.receipt || 0);
          unpaidAmount += Math.max(0, money - receipt);
        });
      }

      customerStats.push({
        customerId: customer.id,
        customerName: customer.fullname,
        receiptCount: customerReceipts.length,
        totalPaid: customerTotal,
        unpaidAmount: unpaidAmount,
        calculatedReceipts: customerReceipts.filter(r => r.calculated).length,
        manualReceipts: customerReceipts.filter(r => !r.calculated).length,
      });
    }

    // Daily statistics
    const dailyStats = {};
    receipts.forEach(receipt => {
      const date = receipt.createdAt.toISOString().split('T')[0];
      if (!dailyStats[date]) {
        dailyStats[date] = {
          date,
          count: 0,
          calculatedCount: 0,
          manualCount: 0,
          totalAmount: 0,
          calculatedAmount: 0,
          manualAmount: 0,
        };
      }
      dailyStats[date].count++;
      const amount = parseFloat(receipt.amount);
      dailyStats[date].totalAmount += amount;

      if (receipt.calculated) {
        dailyStats[date].calculatedCount++;
        dailyStats[date].calculatedAmount += amount;
      } else {
        dailyStats[date].manualCount++;
        dailyStats[date].manualAmount += amount;
      }
    });

    res.json({
      success: true,
      statistics: {
        totalReceipts,
        calculatedReceipts: calculatedReceipts.length,
        manualReceipts: manualReceipts.length,
        totalAmount: totalAmount.toFixed(2),
        calculatedTotal: calculatedTotal.toFixed(2),
        manualTotal: manualTotal.toFixed(2),
        averageAmount: averageAmount.toFixed(2),
        byCustomer: customerStats,
        daily: Object.values(dailyStats),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching statistics",
      error: error.message,
    });
  }
};

/* =====================================================
   GET CUSTOMER PAYMENT SUMMARY
===================================================== */
export const getCustomerPaymentSummary = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { calculated } = req.query;

    // Check if customer exists
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Build where clause for receipts
    const receiptWhere = { customer: customerId };
    if (calculated !== undefined) {
      receiptWhere.calculated = calculated === 'true';
    }

    // Get customer's remain record
    const remain = await Remain.findOne({
      where: { customerId },
    });

    let totalOrderAmount = 0;
    let totalPaid = 0;
    let orderDetails = [];

    if (remain && remain.orderId && remain.orderId.length > 0) {
      const orderItems = await OrderItem.findAll({
        where: { id: remain.orderId },
      });

      orderDetails = orderItems.map(item => {
        const money = parseFloat(item.money || 0);
        const receipt = parseFloat(item.receipt || 0);
        totalOrderAmount += money;
        totalPaid += receipt;

        return {
          id: item.id,
          size: item.size,
          fileName: item.fileName,
          createdAt: item.createdAt,
          money: money,
          paid: receipt,
          remaining: money - receipt,
          status: receipt >= money ? "paid" : receipt > 0 ? "partial" : "unpaid",
        };
      });
    }

    // Get all receipts for this customer
    const receipts = await Receipt.findAll({
      where: receiptWhere,
      order: [["createdAt", "DESC"]],
    });

    const totalReceiptAmount = receipts.reduce((sum, receipt) =>
      sum + parseFloat(receipt.amount || 0), 0
    );

    const calculatedReceipts = receipts.filter(r => r.calculated);
    const manualReceipts = receipts.filter(r => !r.calculated);

    const calculatedTotal = calculatedReceipts.reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );
    const manualTotal = manualReceipts.reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );

    res.json({
      success: true,
      customer: {
        id: customer.id,
        fullname: customer.fullname,
        phoneNumber: customer.phoneNumber,
        isActive: customer.isActive,
        credit: round2(customer.credit),
      },
      summary: {
        totalOrders: orderDetails.length,
        totalOrderAmount,
        totalPaid,
        remainingAmount: totalOrderAmount - totalPaid,
        totalReceipts: receipts.length,
        calculatedReceipts: calculatedReceipts.length,
        manualReceipts: manualReceipts.length,
        totalReceiptAmount,
        calculatedTotal,
        manualTotal,
      },
      orderDetails,
      receipts: receipts.map(r => ({
        id: r.id,
        amount: r.amount,
        calculated: r.calculated,
        description: r.description, // Include description
        createdAt: r.createdAt,
        paymentDetails: parseDetails(r.paymentDetails),
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching payment summary",
      error: error.message,
    });
  }
};

/* =====================================================
   GET RECEIPT SUMMARY (for dashboard)
===================================================== */
export const getReceiptSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const where = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) where.createdAt[Op.lte] = new Date(endDate);
    }

    const receipts = await Receipt.findAll({ where });

    const totalAmount = receipts.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
    const calculatedAmount = receipts.filter(r => r.calculated).reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );
    const manualAmount = receipts.filter(r => !r.calculated).reduce((sum, r) =>
      sum + parseFloat(r.amount || 0), 0
    );

    // Group by customer
    const customerGroups = {};
    receipts.forEach(receipt => {
      if (!customerGroups[receipt.customer]) {
        customerGroups[receipt.customer] = {
          total: 0,
          calculated: 0,
          manual: 0,
          count: 0
        };
      }
      const amount = parseFloat(receipt.amount);
      customerGroups[receipt.customer].total += amount;
      customerGroups[receipt.customer].count++;

      if (receipt.calculated) {
        customerGroups[receipt.customer].calculated += amount;
      } else {
        customerGroups[receipt.customer].manual += amount;
      }
    });

    // Get customer names
    const customerIds = Object.keys(customerGroups);
    const customers = await Customer.findAll({
      where: { id: customerIds },
      attributes: ['id', 'fullname']
    });

    const customerStats = customers.map(customer => ({
      customerId: customer.id,
      customerName: customer.fullname,
      ...customerGroups[customer.id]
    }));

    res.json({
      success: true,
      summary: {
        totalReceipts: receipts.length,
        totalAmount,
        calculatedAmount,
        manualAmount,
        calculatedPercentage: totalAmount > 0 ? (calculatedAmount / totalAmount * 100).toFixed(2) : 0,
        manualPercentage: totalAmount > 0 ? (manualAmount / totalAmount * 100).toFixed(2) : 0,
      },
      customerStats: customerStats.sort((a, b) => b.total - a.total).slice(0, 10), // Top 10 customers
      dailyStats: await getDailyReceiptStats(where),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error fetching receipt summary",
      error: error.message,
    });
  }
};

/* =====================================================
   SEARCH RECEIPTS BY DESCRIPTION
===================================================== */
export const searchReceiptsByDescription = async (req, res) => {
  try {
    const { query, page = 1, limit = 20 } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const pageNumber = parseInt(page);
    const pageLimit = parseInt(limit);
    const offset = (pageNumber - 1) * pageLimit;

    const { rows: receipts, count } = await Receipt.findAndCountAll({
      where: {
        description: {
          [Op.like]: `%${query}%`
        }
      },
      include: [
        {
          model: Customer,
          attributes: ["id", "fullname", "phoneNumber"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: pageLimit,
      offset: offset,
    });

    const totalAmount = receipts.reduce(
      (sum, receipt) => sum + parseFloat(receipt.amount || 0),
      0
    );

    res.json({
      success: true,
      page: pageNumber,
      limit: pageLimit,
      totalRecords: count,
      totalPages: Math.ceil(count / pageLimit),
      totalAmount,
      data: receipts,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error searching receipts",
      error: error.message,
    });
  }
};

/* =====================================================
   HELPER: Get daily receipt statistics
===================================================== */
async function getDailyReceiptStats(where) {
  const receipts = await Receipt.findAll({
    where,
    attributes: [
      [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      [sequelize.fn('SUM', sequelize.col('amount')), 'total'],
      [sequelize.literal(`SUM(CASE WHEN calculated = true THEN amount ELSE 0 END)`), 'calculated'],
      [sequelize.literal(`SUM(CASE WHEN calculated = false THEN amount ELSE 0 END)`), 'manual']
    ],
    group: [sequelize.fn('DATE', sequelize.col('createdAt'))],
    order: [[sequelize.fn('DATE', sequelize.col('createdAt')), 'DESC']],
    limit: 30 // Last 30 days
  });

  return receipts.map(r => ({
    date: r.get('date'),
    count: parseInt(r.get('count') || 0),
    total: parseFloat(r.get('total') || 0),
    calculated: parseFloat(r.get('calculated') || 0),
    manual: parseFloat(r.get('manual') || 0),
  }));
}