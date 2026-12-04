package com.farmwise.backend.payout;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class PayoutDtos {

    private PayoutDtos() {
    }

    public record EarningItemDto(
            UUID id,
            UUID sellerOrderId,
            BigDecimal grossAmountInr,
            BigDecimal commissionRatePct,
            BigDecimal commissionAmountInr,
            BigDecimal refundAdjustmentInr,
            BigDecimal netPayableInr,
            String settlementStatus,
            UUID payoutId,
            OffsetDateTime createdAt) {
    }

    public record FarmerEarningsSummaryResponse(
            BigDecimal totalGrossInr,
            BigDecimal totalCommissionInr,
            BigDecimal pendingSettlementInr,
            BigDecimal settledInr,
            List<EarningItemDto> earnings) {
    }

    public record PayoutResponse(
            UUID id,
            UUID sellerUserId,
            String sellerName,
            String payoutReference,
            BigDecimal amountInr,
            String payoutMethod,
            String status,
            OffsetDateTime processedAt,
            String notes,
            OffsetDateTime createdAt) {
    }

    public record CreatePayoutRequest(
            @NotNull UUID sellerUserId,
            @Size(max = 48) String payoutMethod,
            @Size(max = 500) String notes) {
    }

    public record CreateRefundRequest(
            @NotNull UUID orderId,
            UUID sellerOrderId,
            @NotNull @DecimalMin("0.01") BigDecimal amountInr,
            @NotBlank @Size(max = 500) String reason) {
    }

    public record RefundResponse(
            UUID id,
            UUID orderId,
            UUID sellerOrderId,
            BigDecimal amountInr,
            String reason,
            String status,
            String providerRefundId,
            OffsetDateTime processedAt,
            OffsetDateTime createdAt) {
    }

    public record PaymentTransactionResponse(
            UUID id,
            UUID orderId,
            String orderNumber,
            String provider,
            String providerOrderId,
            String providerPaymentId,
            BigDecimal amountInr,
            String currency,
            String status,
            boolean signatureVerified,
            String statusNote,
            OffsetDateTime createdAt) {
    }
}
