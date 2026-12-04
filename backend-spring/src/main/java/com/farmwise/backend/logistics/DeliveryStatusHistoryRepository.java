package com.farmwise.backend.logistics;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryStatusHistoryRepository extends JpaRepository<DeliveryStatusHistoryEntity, UUID> {
    List<DeliveryStatusHistoryEntity> findByAssignmentIdOrderByCreatedAtAsc(UUID assignmentId);
}
