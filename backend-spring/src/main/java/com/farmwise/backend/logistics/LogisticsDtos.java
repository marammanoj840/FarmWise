package com.farmwise.backend.logistics;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class LogisticsDtos {

    private LogisticsDtos() {
    }

    public record DeliveryZoneResponse(
            UUID id,
            String zoneName,
            String district,
            String state,
            BigDecimal baseFeeInr,
            int estimatedHours,
            boolean active) {
    }

    public record DeliveryHistoryItem(
            UUID id,
            String status,
            UUID updatedByUserId,
            String notes,
            OffsetDateTime createdAt) {
    }

    public record DeliveryProofDto(
            UUID id,
            UUID fileId,
            String imageUrl,
            String receiverName,
            String notes,
            OffsetDateTime createdAt) {
    }

    public record DeliveryAssignmentResponse(
            UUID id,
            UUID sellerOrderId,
            UUID orderId,
            UUID deliveryPartnerUserId,
            String deliveryPartnerName,
            String deliveryMode,
            String pickupAddress,
            String dropAddress,
            String district,
            String state,
            String status,
            OffsetDateTime scheduledPickupAt,
            OffsetDateTime pickedUpAt,
            OffsetDateTime deliveredAt,
            String notes,
            List<DeliveryHistoryItem> history,
            List<DeliveryProofDto> proofs,
            OffsetDateTime createdAt) {
    }

    public record AssignDeliveryRequest(
            @NotNull UUID sellerOrderId,
            UUID deliveryPartnerUserId,
            @Size(max = 32) String deliveryMode,
            @NotBlank @Size(max = 500) String pickupAddress,
            @Size(max = 500) String dropAddress,
            OffsetDateTime scheduledPickupAt,
            @Size(max = 500) String notes) {
    }

    public record UpdateDeliveryStatusRequest(
            @NotBlank @Size(max = 32) String status,
            @Size(max = 500) String notes,
            @Size(max = 16) String recipientConfirmationCode) {
    }

    public record DeliveryProofRequest(
            UUID fileId,
            @NotBlank @Size(max = 1000) String imageUrl,
            @Size(max = 120) String receiverName,
            @Size(max = 500) String notes) {
    }
}
