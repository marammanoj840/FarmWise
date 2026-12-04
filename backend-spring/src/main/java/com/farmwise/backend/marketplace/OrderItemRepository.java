package com.farmwise.backend.marketplace;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItemEntity, UUID> {
    List<OrderItemEntity> findByOrderId(UUID orderId);

    List<OrderItemEntity> findBySellerOrderId(UUID sellerOrderId);

    List<OrderItemEntity> findBySupplierIdOrderByCreatedAtDesc(UUID supplierId);
}
