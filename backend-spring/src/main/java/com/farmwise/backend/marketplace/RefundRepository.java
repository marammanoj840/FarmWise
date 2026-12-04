package com.farmwise.backend.marketplace;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RefundRepository extends JpaRepository<RefundEntity, UUID> {
    List<RefundEntity> findByOrderIdOrderByCreatedAtDesc(UUID orderId);
    List<RefundEntity> findAllByOrderByCreatedAtDesc();
}
