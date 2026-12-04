package com.farmwise.backend.support;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.UUID;

public final class SupportDtos {

    private SupportDtos() {
    }

    public record CreateTicketRequest(
            UUID orderId,
            @NotBlank @Size(max = 48) String category,
            @Size(max = 24) String priority,
            @NotBlank @Size(min = 3, max = 180) String subject,
            @NotBlank @Size(min = 5, max = 4000) String description) {
    }

    public record UpdateTicketRequest(
            @NotBlank @Size(max = 32) String status,
            @NotBlank @Size(max = 4000) String adminResponse) {
    }

    public record TicketResponse(
            UUID id,
            String ticketNumber,
            UUID userId,
            String userName,
            UUID orderId,
            String category,
            String priority,
            String subject,
            String description,
            String status,
            String adminResponse,
            OffsetDateTime resolvedAt,
            OffsetDateTime createdAt) {
    }

    public record CreateDisputeRequest(
            UUID sellerOrderId,
            @NotBlank @Size(max = 80) String reason,
            @NotBlank @Size(min = 5, max = 4000) String description,
            @Size(max = 1000) String evidenceUrl) {
    }

    public record ResolveDisputeRequest(
            @NotBlank @Size(max = 32) String status,
            @NotBlank @Size(max = 60) String resolutionOutcome,
            @NotBlank @Size(max = 4000) String resolutionNote) {
    }

    public record DisputeResponse(
            UUID id,
            String disputeNumber,
            UUID orderId,
            UUID sellerOrderId,
            UUID raisedByUserId,
            String raisedByName,
            String reason,
            String description,
            String evidenceUrl,
            String status,
            String resolutionOutcome,
            String resolutionNote,
            OffsetDateTime resolvedAt,
            OffsetDateTime createdAt) {
    }
}
