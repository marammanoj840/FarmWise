package com.farmwise.backend.payout;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "farmer_earnings")
public class FarmerEarningEntity extends BaseAuditEntity {

    @Column(name = "seller_user_id", nullable = false)
    private UUID sellerUserId;

    @Column(name = "seller_order_id", nullable = false, unique = true)
    private UUID sellerOrderId;

    @Column(name = "gross_amount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal grossAmountInr;

    @Column(name = "commission_rate_pct", nullable = false, precision = 6, scale = 2)
    private BigDecimal commissionRatePct;

    @Column(name = "commission_amount_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal commissionAmountInr;

    @Column(name = "refund_adjustment_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal refundAdjustmentInr = BigDecimal.ZERO;

    @Column(name = "net_payable_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal netPayableInr;

    @Column(name = "settlement_status", nullable = false, length = 32)
    private String settlementStatus = "PENDING_SETTLEMENT";

    @Column(name = "payout_id")
    private UUID payoutId;

    public UUID getSellerUserId() { return sellerUserId; }
    public void setSellerUserId(UUID sellerUserId) { this.sellerUserId = sellerUserId; }
    public UUID getSellerOrderId() { return sellerOrderId; }
    public void setSellerOrderId(UUID sellerOrderId) { this.sellerOrderId = sellerOrderId; }
    public BigDecimal getGrossAmountInr() { return grossAmountInr; }
    public void setGrossAmountInr(BigDecimal grossAmountInr) { this.grossAmountInr = grossAmountInr; }
    public BigDecimal getCommissionRatePct() { return commissionRatePct; }
    public void setCommissionRatePct(BigDecimal commissionRatePct) { this.commissionRatePct = commissionRatePct; }
    public BigDecimal getCommissionAmountInr() { return commissionAmountInr; }
    public void setCommissionAmountInr(BigDecimal commissionAmountInr) { this.commissionAmountInr = commissionAmountInr; }
    public BigDecimal getRefundAdjustmentInr() { return refundAdjustmentInr; }
    public void setRefundAdjustmentInr(BigDecimal refundAdjustmentInr) { this.refundAdjustmentInr = refundAdjustmentInr; }
    public BigDecimal getNetPayableInr() { return netPayableInr; }
    public void setNetPayableInr(BigDecimal netPayableInr) { this.netPayableInr = netPayableInr; }
    public String getSettlementStatus() { return settlementStatus; }
    public void setSettlementStatus(String settlementStatus) { this.settlementStatus = settlementStatus; }
    public UUID getPayoutId() { return payoutId; }
    public void setPayoutId(UUID payoutId) { this.payoutId = payoutId; }
}
