import express from 'express';
import {
  createReceipt,
  getAllReceipts,
  getReceiptById,
  getReceiptsByCustomer,
  updateReceipt,
  deleteReceipt,
  getReceiptStatistics,
  getCustomerPaymentSummary,
  getReceiptsByDateRange,
  getUnpaidOrdersForCustomer,
  getCustomersBalance,
  payFromCredit,
  getCustomerCredit,
  getCreditPayments,
  deleteCreditPayment,
} from '../Controllers/ReceiptController.js';

const ReceiptRoute = express.Router();

ReceiptRoute.post('/', createReceipt);

// ---- Date selection & customer credit ----
ReceiptRoute.get('/customers-balance', getCustomersBalance);
ReceiptRoute.get('/unpaid-orders/:customerId', getUnpaidOrdersForCustomer);
ReceiptRoute.post('/pay-from-credit', payFromCredit);
ReceiptRoute.get('/credit/:customerId', getCustomerCredit);
ReceiptRoute.get('/credit-payments', getCreditPayments);
ReceiptRoute.delete('/credit-payments/:id', deleteCreditPayment);

ReceiptRoute.get("/date_range", getReceiptsByDateRange);
ReceiptRoute.get('/', getAllReceipts);
ReceiptRoute.get('/statistics', getReceiptStatistics);
ReceiptRoute.get('/customer-summary/:customerId', getCustomerPaymentSummary);
ReceiptRoute.get('/customer/:customerId', getReceiptsByCustomer);
ReceiptRoute.get('/:id', getReceiptById);
ReceiptRoute.put('/:id', updateReceipt);
ReceiptRoute.delete('/:id', deleteReceipt);

export default ReceiptRoute;
