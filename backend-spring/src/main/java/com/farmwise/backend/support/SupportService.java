package com.farmwise.backend.support;

import com.farmwise.backend.admin.AuditLogService;
import com.farmwise.backend.exception.ForbiddenOperationException;
import com.farmwise.backend.exception.ResourceNotFoundException;
import com.farmwise.backend.marketplace.OrderEntity;
import com.farmwise.backend.marketplace.OrderRepository;
import com.farmwise.backend.marketplace.SellerOrderRepository;
import com.farmwise.backend.notification.NotificationService;
import com.farmwise.backend.security.FarmWiseUserPrincipal;
import com.farmwise.backend.security.SecurityUtils;
import com.farmwise.backend.support.SupportDtos.CreateDisputeRequest;
import com.farmwise.backend.support.SupportDtos.CreateTicketRequest;
import com.farmwise.backend.support.SupportDtos.DisputeResponse;
import com.farmwise.backend.support.SupportDtos.ResolveDisputeRequest;
import com.farmwise.backend.support.SupportDtos.TicketResponse;
import com.farmwise.backend.support.SupportDtos.UpdateTicketRequest;
import com.farmwise.backend.user.UserEntity;
import com.farmwise.backend.user.UserRepository;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SupportService {

    private final SupportTicketRepository ticketRepository;
    private final DisputeRepository disputeRepository;
    private final OrderRepository orderRepository;
    private final SellerOrderRepository sellerOrderRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;
    private final Clock utcClock;

    public SupportService(
            SupportTicketRepository ticketRepository,
            DisputeRepository disputeRepository,
            OrderRepository orderRepository,
            SellerOrderRepository sellerOrderRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            AuditLogService auditLogService,
            Clock utcClock) {
        this.ticketRepository = ticketRepository;
        this.disputeRepository = disputeRepository;
        this.orderRepository = orderRepository;
        this.sellerOrderRepository = sellerOrderRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
        this.utcClock = utcClock;
    }

    @Transactional
    public TicketResponse createTicket(CreateTicketRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        SupportTicketEntity t = new SupportTicketEntity();
        t.setTicketNumber("FW-TKT-" + System.currentTimeMillis());
        t.setUserId(userId);
        t.setOrderId(req.orderId());
        t.setCategory(req.category().trim().toUpperCase());
        t.setPriority(req.priority() != null && !req.priority().isBlank() ? req.priority().trim().toUpperCase() : "MEDIUM");
        t.setSubject(req.subject().trim());
        t.setDescription(req.description().trim());
        t.setStatus("OPEN");
        return toTicketResponse(ticketRepository.save(t));
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> myTickets() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return ticketRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toTicketResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TicketResponse> allTickets() {
        return ticketRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toTicketResponse)
                .toList();
    }

    @Transactional
    public TicketResponse respondToTicket(UUID ticketId, UpdateTicketRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        SupportTicketEntity t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found."));
        String status = req.status().trim().toUpperCase();
        t.setStatus(status);
        t.setAdminResponse(req.adminResponse().trim());
        if ("RESOLVED".equals(status) || "CLOSED".equals(status)) {
            t.setResolvedBy(actor.getUserId());
            t.setResolvedAt(OffsetDateTime.now(utcClock));
        }
        t = ticketRepository.save(t);
        notificationService.notify(
                t.getUserId(),
                "SUPPORT",
                "Ticket " + t.getTicketNumber() + " Updated: " + status,
                req.adminResponse().trim(),
                "/app/support");
        auditLogService.record(
                actor.getUserId(), actor.getEmail(), "ADMIN_TICKET_UPDATED", "SUPPORT_TICKET",
                ticketId.toString(), Map.of("status", status), ipAddress);
        return toTicketResponse(t);
    }

    @Transactional
    public DisputeResponse raiseDispute(UUID orderId, CreateDisputeRequest req) {
        UUID userId = SecurityUtils.requireCurrentUserId();
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        boolean allowed = order.getUserId().equals(userId) || SecurityUtils.isAdmin();
        if (!allowed) {
            allowed = sellerOrderRepository.findByOrderIdOrderByCreatedAtAsc(orderId).stream()
                    .anyMatch(so -> so.getSellerUserId().equals(userId));
        }
        if (!allowed) {
            throw new ForbiddenOperationException("You cannot raise a dispute on this order.");
        }

        DisputeEntity d = new DisputeEntity();
        d.setDisputeNumber("FW-DSP-" + System.currentTimeMillis());
        d.setOrderId(orderId);
        d.setSellerOrderId(req.sellerOrderId());
        d.setRaisedByUserId(userId);
        d.setReason(req.reason().trim());
        d.setDescription(req.description().trim());
        d.setEvidenceUrl(req.evidenceUrl());
        d.setStatus("OPEN");
        d = disputeRepository.save(d);

        notificationService.notify(
                userId,
                "DISPUTE",
                "Dispute Logged: " + d.getDisputeNumber(),
                "Our compliance team will review your order dispute (" + req.reason() + ").",
                "/app/support");
        return toDisputeResponse(d);
    }

    @Transactional(readOnly = true)
    public List<DisputeResponse> myDisputes() {
        UUID userId = SecurityUtils.requireCurrentUserId();
        return disputeRepository.findByRaisedByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toDisputeResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DisputeResponse> allDisputes() {
        return disputeRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toDisputeResponse)
                .toList();
    }

    @Transactional
    public DisputeResponse resolveDispute(UUID disputeId, ResolveDisputeRequest req, String ipAddress) {
        FarmWiseUserPrincipal actor = SecurityUtils.requireCurrentPrincipal();
        DisputeEntity d = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ResourceNotFoundException("Dispute not found."));
        d.setStatus(req.status().trim().toUpperCase());
        d.setResolutionOutcome(req.resolutionOutcome().trim().toUpperCase());
        d.setResolutionNote(req.resolutionNote().trim());
        d.setResolvedBy(actor.getUserId());
        d.setResolvedAt(OffsetDateTime.now(utcClock));
        d = disputeRepository.save(d);

        notificationService.notify(
                d.getRaisedByUserId(),
                "DISPUTE",
                "Dispute Resolved: " + d.getDisputeNumber(),
                "Outcome: " + d.getResolutionOutcome() + " — " + d.getResolutionNote(),
                "/app/support");

        auditLogService.record(
                actor.getUserId(), actor.getEmail(), "ADMIN_DISPUTE_RESOLVED", "DISPUTE",
                disputeId.toString(), Map.of("status", d.getStatus(), "outcome", d.getResolutionOutcome()), ipAddress);

        return toDisputeResponse(d);
    }

    private TicketResponse toTicketResponse(SupportTicketEntity t) {
        String name = userRepository.findById(t.getUserId()).map(UserEntity::getFullName).orElse("User");
        return new TicketResponse(
                t.getId(), t.getTicketNumber(), t.getUserId(), name, t.getOrderId(),
                t.getCategory(), t.getPriority(), t.getSubject(), t.getDescription(),
                t.getStatus(), t.getAdminResponse(), t.getResolvedAt(), t.getCreatedAt());
    }

    private DisputeResponse toDisputeResponse(DisputeEntity d) {
        String name = userRepository.findById(d.getRaisedByUserId()).map(UserEntity::getFullName).orElse("User");
        return new DisputeResponse(
                d.getId(), d.getDisputeNumber(), d.getOrderId(), d.getSellerOrderId(),
                d.getRaisedByUserId(), name, d.getReason(), d.getDescription(),
                d.getEvidenceUrl(), d.getStatus(), d.getResolutionOutcome(),
                d.getResolutionNote(), d.getResolvedAt(), d.getCreatedAt());
    }
}
