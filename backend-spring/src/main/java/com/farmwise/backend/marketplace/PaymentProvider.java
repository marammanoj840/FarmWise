package com.farmwise.backend.marketplace;

import java.math.BigDecimal;

public interface PaymentProvider {
    String providerName();

    boolean isConfigured();

    PaymentCreationResult initiateOrderPayment(String orderNumber, BigDecimal amount, String currency);

    boolean verifyCheckoutSignature(String providerOrderId, String providerPaymentId, String signature);

    boolean verifyWebhookSignature(String rawPayload, String signatureHeader);

    record PaymentCreationResult(
            String provider,
            String paymentStatus,
            String orderStatus,
            String providerOrderId,
            String notice) {

        public PaymentCreationResult(String provider, String paymentStatus, String orderStatus, String notice) {
            this(provider, paymentStatus, orderStatus, null, notice);
        }
    }
}
