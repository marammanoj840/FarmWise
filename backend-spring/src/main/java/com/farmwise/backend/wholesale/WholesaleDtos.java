package com.farmwise.backend.wholesale;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class WholesaleDtos {

    private WholesaleDtos() {
    }

    public record QuotationItemInput(
            @NotNull UUID productId,
            @Min(1) int requestedQuantity,
            @NotNull @DecimalMin("0.01") BigDecimal proposedUnitPriceInr) {
    }

    public record CreateQuotationRequest(
            @NotEmpty @Valid List<QuotationItemInput> items,
            @Size(max = 32) String deliveryMode,
            @NotBlank @Size(max = 500) String deliveryAddress,
            LocalDate validUntil,
            @Size(max = 2000) String notes) {
    }

    public record FarmerQuoteItemUpdate(
            @NotNull UUID quotationItemId,
            @NotNull @DecimalMin("0.01") BigDecimal quotedUnitPriceInr) {
    }

    public record FarmerQuoteRequest(
            @NotEmpty @Valid List<FarmerQuoteItemUpdate> itemQuotes,
            @Size(max = 2000) String message) {
    }

    public record QuotationMessageRequest(
            @DecimalMin("0.01") BigDecimal offeredTotalInr,
            @NotBlank @Size(max = 2000) String message) {
    }

    public record AcceptQuotationRequest(
            @NotBlank @Size(max = 120) String shippingName,
            @NotBlank @Size(max = 32) String shippingPhone,
            @NotBlank @Size(max = 500) String shippingAddress,
            @NotBlank @Size(max = 100) String shippingCity,
            @NotBlank @Size(max = 100) String shippingState,
            @NotBlank @Size(max = 20) String shippingPostalCode,
            @Size(max = 32) String deliveryMode) {
    }

    public record QuotationItemDto(
            UUID id,
            UUID productId,
            String productName,
            String unit,
            int requestedQuantity,
            BigDecimal proposedUnitPriceInr,
            BigDecimal quotedUnitPriceInr,
            BigDecimal lineTotalInr) {
    }

    public record QuotationMessageDto(
            UUID id,
            UUID senderUserId,
            String senderName,
            String senderRole,
            BigDecimal offeredTotalInr,
            String message,
            OffsetDateTime createdAt) {
    }

    public record QuotationResponse(
            UUID id,
            String quotationNumber,
            UUID buyerUserId,
            String buyerName,
            String businessName,
            UUID farmerUserId,
            String farmerName,
            String status,
            String currency,
            BigDecimal totalProposedInr,
            BigDecimal totalAgreedInr,
            String deliveryMode,
            String deliveryAddress,
            LocalDate validUntil,
            UUID convertedOrderId,
            String notes,
            List<QuotationItemDto> items,
            List<QuotationMessageDto> messages,
            OffsetDateTime createdAt) {
    }

    public record RecurringOrderRequest(
            @NotNull UUID productId,
            @Min(1) int quantity,
            @NotBlank @Size(max = 32) String frequency,
            @NotNull LocalDate nextDeliveryDate,
            @NotNull @DecimalMin("0.01") BigDecimal agreedUnitPriceInr,
            @Size(max = 500) String notes) {
    }

    public record RecurringOrderResponse(
            UUID id,
            UUID buyerUserId,
            String buyerName,
            UUID farmerUserId,
            String farmerName,
            UUID productId,
            String productName,
            int quantity,
            String unit,
            String frequency,
            LocalDate nextDeliveryDate,
            BigDecimal agreedUnitPriceInr,
            String status,
            String notes,
            OffsetDateTime createdAt) {
    }
}
