package com.farmwise.backend.marketplace;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<PaymentEntity, UUID> {
    Optional<PaymentEntity> findFirstByOrderIdOrderByCreatedAtDesc(UUID orderId);
    Optional<PaymentEntity> findByProviderOrderId(String providerOrderId);
    List<PaymentEntity> findByOrderIdOrderByCreatedAtDesc(UUID orderId);
    List<PaymentEntity> findAllByOrderByCreatedAtDesc();
    Optional<PaymentEntity> findByWebhookEventId(String webhookEventId);
}
