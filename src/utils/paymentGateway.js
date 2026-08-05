// Stub adapter for Pakistani payment gateways (JazzCash / Easypaisa).
// Swap the body of `initiateGatewayPayment` with real gateway API calls once
// merchant credentials are available - the rest of the app only depends on
// this function's return shape, so nothing else needs to change (FR-04.3).

export const initiateGatewayPayment = async ({ payment, order, method }) => {
  // Real integration would call JazzCash/Easypaisa's API here and return
  // their hosted checkout redirect URL + their transaction reference.
  const fakeTransactionId = `${method.toUpperCase()}-${Date.now()}`;

  return {
    redirectUrl: `https://sandbox.${method}.example/pay?txn=${fakeTransactionId}`,
    gatewayTransactionId: fakeTransactionId,
  };
};
