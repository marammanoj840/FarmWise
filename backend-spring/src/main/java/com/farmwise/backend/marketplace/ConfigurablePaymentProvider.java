package com.farmwise.backend.marketplace;

import com.farmwise.backend.config.IntegrationConfig.IntegrationProperties;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

@Component
public class ConfigurablePaymentProvider implements PaymentProvider {

    private final IntegrationProperties properties;

    public ConfigurablePaymentProvider(IntegrationProperties properties) {
        this.properties = properties;
    }

    @Override
    public String providerName() {
        return properties.getPayment().getProvider();
    }

    @Override
    public boolean isConfigured() {
        return properties.getPayment().isConfigured();
    }

    @Override
    public PaymentCreationResult initiateOrderPayment(String orderNumber, BigDecimal amount, String currency) {
        if (!isConfigured()) {
            return new PaymentCreationResult(
                    "unconfigured",
                    "UNCONFIGURED",
                    "PENDING_PAYMENT_CONFIG",
                    null,
                    "Live payment gateway credentials are not configured. "
                            + "Order " + orderNumber + " has been recorded for offline/invoice follow-up without online card/UPI capture.");
        }
        String providerOrderRef = "order_fw_" + orderNumber.replaceAll("[^A-Za-z0-9]", "");
        return new PaymentCreationResult(
                providerName(),
                "PENDING_GATEWAY_CAPTURE",
                "AWAITING_PAYMENT",
                providerOrderRef,
                "Payment intent initialized with configured provider " + providerName()
                        + " (ref: " + providerOrderRef + "). Complete verification via signed callback.");
    }

    @Override
    public boolean verifyCheckoutSignature(String providerOrderId, String providerPaymentId, String signature) {
        if (!isConfigured()) {
            return false;
        }
        String secret = properties.getPayment().getKeySecret();
        if (secret == null || secret.isBlank() || providerOrderId == null || providerPaymentId == null || signature == null) {
            return false;
        }
        String expected = hmacSha256Hex(providerOrderId + "|" + providerPaymentId, secret);
        return constantTimeEquals(expected, signature.trim().toLowerCase());
    }

    @Override
    public boolean verifyWebhookSignature(String rawPayload, String signatureHeader) {
        String secret = properties.getPayment().getWebhookSecret();
        if (secret == null || secret.isBlank() || rawPayload == null || signatureHeader == null) {
            return false;
        }
        String expected = hmacSha256Hex(rawPayload, secret);
        return constantTimeEquals(expected, signatureHeader.trim().toLowerCase());
    }

    public static String hmacSha256Hex(String payload, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to compute HMAC-SHA256 signature", ex);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
