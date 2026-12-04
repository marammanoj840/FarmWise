package com.farmwise.backend.support;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "disputes")
public class DisputeEntity extends BaseAuditEntity {

    @Column(name = "dispute_number", nullable = false, unique = true, length = 48)
    private String disputeNumber;

    @Column(name = "order_id", nullable = false)
    private UUID orderId;

    @Column(name = "seller_order_id")
    private UUID sellerOrderId;

    @Column(name = "raised_by_user_id", nullable = false)
    private UUID raisedByUserId;

    @Column(name = "reason", nullable = false, length = 80)
    private String reason;

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "evidence_url", length = 1000)
    private String evidenceUrl;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "OPEN";

    @Column(name = "resolution_outcome", length = 60)
    private String resolutionOutcome;

    @Column(name = "resolution_note", columnDefinition = "TEXT")
    private String resolutionNote;

    @Column(name = "resolved_by")
    private UUID resolvedBy;

    @Column(name = "resolved_at")
    private OffsetDateTime resolvedAt;

    public String getDisputeNumber() { return disputeNumber; }
    public void setDisputeNumber(String disputeNumber) { this.disputeNumber = disputeNumber; }
    public UUID getOrderId() { return orderId; }
    public void setOrderId(UUID orderId) { this.orderId = orderId; }
    public UUID getSellerOrderId() { return sellerOrderId; }
    public void setSellerOrderId(UUID sellerOrderId) { this.sellerOrderId = sellerOrderId; }
    public UUID getRaisedByUserId() { return raisedByUserId; }
    public void setRaisedByUserId(UUID raisedByUserId) { this.raisedByUserId = raisedByUserId; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getEvidenceUrl() { return evidenceUrl; }
    public void setEvidenceUrl(String evidenceUrl) { this.evidenceUrl = evidenceUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getResolutionOutcome() { return resolutionOutcome; }
    public void setResolutionOutcome(String resolutionOutcome) { this.resolutionOutcome = resolutionOutcome; }
    public String getResolutionNote() { return resolutionNote; }
    public void setResolutionNote(String resolutionNote) { this.resolutionNote = resolutionNote; }
    public UUID getResolvedBy() { return resolvedBy; }
    public void setResolvedBy(UUID resolvedBy) { this.resolvedBy = resolvedBy; }
    public OffsetDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(OffsetDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
}
