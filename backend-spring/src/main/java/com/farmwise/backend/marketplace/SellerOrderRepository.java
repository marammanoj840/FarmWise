package com.farmwise.backend.marketplace;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SellerOrderRepository extends JpaRepository<SellerOrderEntity, UUID> {
    List<SellerOrderEntity> findByOrderIdOrderByCreatedAtAsc(UUID orderId);
    List<SellerOrderEntity> findBySellerUserIdOrderByCreatedAtDesc(UUID sellerUserId);
    List<SellerOrderEntity> findAllByOrderByCreatedAtDesc();
}
