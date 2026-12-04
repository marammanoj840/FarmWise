package com.farmwise.backend.wholesale;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuotationMessageRepository extends JpaRepository<QuotationMessageEntity, UUID> {
    List<QuotationMessageEntity> findByQuotationIdOrderByCreatedAtAsc(UUID quotationId);
}
