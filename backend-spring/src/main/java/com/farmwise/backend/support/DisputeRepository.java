package com.farmwise.backend.support;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DisputeRepository extends JpaRepository<DisputeEntity, UUID> {
    List<DisputeEntity> findByRaisedByUserIdOrderByCreatedAtDesc(UUID userId);
    List<DisputeEntity> findByOrderIdOrderByCreatedAtDesc(UUID orderId);
    List<DisputeEntity> findAllByOrderByCreatedAtDesc();
}
