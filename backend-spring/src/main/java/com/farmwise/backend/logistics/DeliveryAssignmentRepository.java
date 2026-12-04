package com.farmwise.backend.logistics;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryAssignmentRepository extends JpaRepository<DeliveryAssignmentEntity, UUID> {
    List<DeliveryAssignmentEntity> findByDeliveryPartnerUserIdOrderByCreatedAtDesc(UUID partnerUserId);
    List<DeliveryAssignmentEntity> findByOrderIdOrderByCreatedAtDesc(UUID orderId);
    List<DeliveryAssignmentEntity> findBySellerOrderIdOrderByCreatedAtDesc(UUID sellerOrderId);
    List<DeliveryAssignmentEntity> findAllByOrderByCreatedAtDesc();
}
