package com.farmwise.backend.user;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryPartnerProfileRepository extends JpaRepository<DeliveryPartnerProfileEntity, UUID> {
    Optional<DeliveryPartnerProfileEntity> findByUserId(UUID userId);
    List<DeliveryPartnerProfileEntity> findByAvailableTrueOrderByCompletedDeliveriesDesc();
}
