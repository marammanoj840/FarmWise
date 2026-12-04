package com.farmwise.backend.wholesale;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "quotation_items")
public class QuotationItemEntity extends BaseAuditEntity {

    @Column(name = "quotation_id", nullable = false)
    private UUID quotationId;

    @Column(name = "product_id", nullable = false)
    private UUID productId;

    @Column(name = "product_name_snapshot", nullable = false, length = 180)
    private String productNameSnapshot;

    @Column(name = "unit_snapshot", nullable = false, length = 32)
    private String unitSnapshot;

    @Column(name = "requested_quantity", nullable = false)
    private int requestedQuantity;

    @Column(name = "proposed_unit_price_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal proposedUnitPriceInr;

    @Column(name = "quoted_unit_price_inr", precision = 14, scale = 2)
    private BigDecimal quotedUnitPriceInr;

    @Column(name = "line_total_inr", nullable = false, precision = 14, scale = 2)
    private BigDecimal lineTotalInr;

    public UUID getQuotationId() { return quotationId; }
    public void setQuotationId(UUID quotationId) { this.quotationId = quotationId; }
    public UUID getProductId() { return productId; }
    public void setProductId(UUID productId) { this.productId = productId; }
    public String getProductNameSnapshot() { return productNameSnapshot; }
    public void setProductNameSnapshot(String productNameSnapshot) { this.productNameSnapshot = productNameSnapshot; }
    public String getUnitSnapshot() { return unitSnapshot; }
    public void setUnitSnapshot(String unitSnapshot) { this.unitSnapshot = unitSnapshot; }
    public int getRequestedQuantity() { return requestedQuantity; }
    public void setRequestedQuantity(int requestedQuantity) { this.requestedQuantity = requestedQuantity; }
    public BigDecimal getProposedUnitPriceInr() { return proposedUnitPriceInr; }
    public void setProposedUnitPriceInr(BigDecimal proposedUnitPriceInr) { this.proposedUnitPriceInr = proposedUnitPriceInr; }
    public BigDecimal getQuotedUnitPriceInr() { return quotedUnitPriceInr; }
    public void setQuotedUnitPriceInr(BigDecimal quotedUnitPriceInr) { this.quotedUnitPriceInr = quotedUnitPriceInr; }
    public BigDecimal getLineTotalInr() { return lineTotalInr; }
    public void setLineTotalInr(BigDecimal lineTotalInr) { this.lineTotalInr = lineTotalInr; }
}
