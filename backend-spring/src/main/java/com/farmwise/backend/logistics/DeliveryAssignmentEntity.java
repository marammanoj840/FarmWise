package com.farmwise.backend.logistics;

import com.farmwise.backend.entity.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "delivery_assignments")
public class DeliveryAssignmentEntity extends BaseAuditEntity {

    @Column(name = "seller_order_id", nullable = false)
    private UUID sellerOrderId;

    @Column(name = "order_id", nullable = false)
    private UUID orderId;

    @Column(name = "delivery_partner_user_id")
    private UUID deliveryPartnerUserId;

    @Column(name = "delivery_mode", nullable = false, length = 32)
    private String deliveryMode = "FARMWISE_PARTNER";

    @Column(name = "pickup_address", nullable = false, length = 500)
    private String pickupAddress;

    @Column(name = "drop_address", nullable = false, length = 500)
    private String dropAddress;

    @Column(name = "district", length = 120)
    private String district;

    @Column(name = "state", length = 120)
    private String state;

    @Column(name = "status", nullable = false, length = 32)
    private String status = "ASSIGNED";

    @Column(name = "scheduled_pickup_at")
    private OffsetDateTime scheduledPickupAt;

    @Column(name = "picked_up_at")
    private OffsetDateTime pickedUpAt;

    @Column(name = "delivered_at")
    private OffsetDateTime deliveredAt;

    @Column(name = "recipient_confirmation_code", length = 16)
    private String recipientConfirmationCode;

    @Column(name = "notes", length = 500)
    private String notes;

    public UUID getSellerOrderId() { return sellerOrderId; }
    public void setSellerOrderId(UUID sellerOrderId) { this.sellerOrderId = sellerOrderId; }
    public UUID getOrderId() { return orderId; }
    public void setOrderId(UUID orderId) { this.orderId = orderId; }
    public UUID getDeliveryPartnerUserId() { return deliveryPartnerUserId; }
    public void setDeliveryPartnerUserId(UUID deliveryPartnerUserId) { this.deliveryPartnerUserId = deliveryPartnerUserId; }
    public String getDeliveryMode() { return deliveryMode; }
    public void setDeliveryMode(String deliveryMode) { this.deliveryMode = deliveryMode; }
    public String getPickupAddress() { return pickupAddress; }
    public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }
    public String getDropAddress() { return dropAddress; }
    public void setDropAddress(String dropAddress) { this.dropAddress = dropAddress; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public OffsetDateTime getScheduledPickupAt() { return scheduledPickupAt; }
    public void setScheduledPickupAt(OffsetDateTime scheduledPickupAt) { this.scheduledPickupAt = scheduledPickupAt; }
    public OffsetDateTime getPickedUpAt() { return pickedUpAt; }
    public void setPickedUpAt(OffsetDateTime pickedUpAt) { this.pickedUpAt = pickedUpAt; }
    public OffsetDateTime getDeliveredAt() { return deliveredAt; }
    public void setDeliveredAt(OffsetDateTime deliveredAt) { this.deliveredAt = deliveredAt; }
    public String getRecipientConfirmationCode() { return recipientConfirmationCode; }
    public void setRecipientConfirmationCode(String recipientConfirmationCode) { this.recipientConfirmationCode = recipientConfirmationCode; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
