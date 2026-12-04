package com.farmwise.backend.support;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportTicketRepository extends JpaRepository<SupportTicketEntity, UUID> {
    List<SupportTicketEntity> findByUserIdOrderByCreatedAtDesc(UUID userId);
    List<SupportTicketEntity> findAllByOrderByCreatedAtDesc();
}
