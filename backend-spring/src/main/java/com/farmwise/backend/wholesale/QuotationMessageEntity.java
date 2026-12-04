package com.farmwise.backend.wholesale;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "quotation_messages")
public class QuotationMessageEntity extends BaseAuditEntity {

    @Column(name = "quotation_id", nullable = false)
    private UUID quotationId;

    @Column(name = "sender_user_id", nullable = false)
    private UUID senderUserId;

    @Column(name = "sender_role", nullable = false, length = 32)
    private String senderRole;

    @Column(name = "offered_total_inr", precision = 14, scale = 2)
    private BigDecimal offeredTotalInr;

    @Column(name = "message", nullable = false, columnDefinition = "TEXT")
    private String message;

    public UUID getQuotationId() { return quotationId; }
    public void setQuotationId(UUID quotationId) { this.quotationId = quotationId; }
    public UUID getSenderUserId() { return senderUserId; }
    public void setSenderUserId(UUID senderUserId) { this.senderUserId = senderUserId; }
    public String getSenderRole() { return senderRole; }
    public void setSenderRole(String senderRole) { this.senderRole = senderRole; }
    public BigDecimal getOfferedTotalInr() { return offeredTotalInr; }
    public void setOfferedTotalInr(BigDecimal offeredTotalInr) { this.offeredTotalInr = offeredTotalInr; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
