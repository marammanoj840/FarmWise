package com.farmwise.backend.payout;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommissionRepository extends JpaRepository<CommissionEntity, UUID> {
    Optional<CommissionEntity> findBySellerOrderId(UUID sellerOrderId);
}
