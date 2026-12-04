package com.farmwise.backend.payout;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "commissions")
public class CommissionEntity extends BaseAuditEntity {

    @Column(name = "seller_order_id", nullable = false, unique = true)
    private UUID sellerOrderId;

    @Column(name = "gross_amount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal grossAmountInr;

    @Column(name = "commission_rate_pct", nullable = false, precision = 6, scale = 2)
    private BigDecimal commissionRatePct;

    @Column(name = "commission_amount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal commissionAmountInr;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "RECORDED";

    public UUID getSellerOrderId() { return sellerOrderId; }
    public void setSellerOrderId(UUID sellerOrderId) { this.sellerOrderId = sellerOrderId; }
    public BigDecimal getGrossAmountInr() { return grossAmountInr; }
    public void setGrossAmountInr(BigDecimal grossAmountInr) { this.grossAmountInr = grossAmountInr; }
    public BigDecimal getCommissionRatePct() { return commissionRatePct; }
    public void setCommissionRatePct(BigDecimal commissionRatePct) { this.commissionRatePct = commissionRatePct; }
    public BigDecimal getCommissionAmountInr() { return commissionAmountInr; }
    public void setCommissionAmountInr(BigDecimal commissionAmountInr) { this.commissionAmountInr = commissionAmountInr; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
