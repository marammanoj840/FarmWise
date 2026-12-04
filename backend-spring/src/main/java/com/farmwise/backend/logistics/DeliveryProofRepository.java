package com.farmwise.backend.logistics;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryProofRepository extends JpaRepository<DeliveryProofEntity, UUID> {
    List<DeliveryProofEntity> findByAssignmentIdOrderByCreatedAtDesc(UUID assignmentId);
}
