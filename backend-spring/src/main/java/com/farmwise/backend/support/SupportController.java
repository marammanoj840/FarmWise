package com.farmwise.backend.support;

import com.farmwise.backend.support.SupportDtos.CreateDisputeRequest;
import com.farmwise.backend.support.SupportDtos.CreateTicketRequest;
import com.farmwise.backend.support.SupportDtos.DisputeResponse;
import com.farmwise.backend.support.SupportDtos.ResolveDisputeRequest;
import com.farmwise.backend.support.SupportDtos.TicketResponse;
import com.farmwise.backend.support.SupportDtos.UpdateTicketRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Support & Disputes", description = "Customer/farmer support tickets and order dispute resolution")
public class SupportController {

    private final SupportService supportService;

    public SupportController(SupportService supportService) {
        this.supportService = supportService;
    }

    @GetMapping("/support/tickets")
    @Operation(summary = "List support tickets submitted by authenticated user")
    public ResponseEntity<List<TicketResponse>> myTickets() {
        return ResponseEntity.ok(supportService.myTickets());
    }

    @PostMapping("/support/tickets")
    @Operation(summary = "Create a new support ticket")
    public ResponseEntity<TicketResponse> createTicket(@Valid @RequestBody CreateTicketRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(supportService.createTicket(request));
    }

    @GetMapping("/disputes/my")
    @Operation(summary = "List order disputes raised by authenticated user")
    public ResponseEntity<List<DisputeResponse>> myDisputes() {
        return ResponseEntity.ok(supportService.myDisputes());
    }

    @PostMapping("/orders/{orderId}/disputes")
    @Operation(summary = "Raise a formal dispute on an accessible order")
    public ResponseEntity<DisputeResponse> raiseDispute(
            @PathVariable UUID orderId, @Valid @RequestBody CreateDisputeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(supportService.raiseDispute(orderId, request));
    }

    @GetMapping("/admin/support/tickets")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all platform support tickets")
    public ResponseEntity<List<TicketResponse>> allTickets() {
        return ResponseEntity.ok(supportService.allTickets());
    }

    @PatchMapping("/admin/support/tickets/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Respond to and update status of a support ticket")
    public ResponseEntity<TicketResponse> respondTicket(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateTicketRequest request,
            HttpServletRequest servletRequest) {
        return ResponseEntity.ok(supportService.respondToTicket(id, request, servletRequest.getRemoteAddr()));
    }

    @GetMapping("/admin/disputes")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all order disputes")
    public ResponseEntity<List<DisputeResponse>> allDisputes() {
        return ResponseEntity.ok(supportService.allDisputes());
    }

    @PatchMapping("/admin/disputes/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Resolve an order dispute")
    public ResponseEntity<DisputeResponse> resolveDispute(
            @PathVariable UUID id,
            @Valid @RequestBody ResolveDisputeRequest request,
            HttpServletRequest servletRequest) {
        return ResponseEntity.ok(supportService.resolveDispute(id, request, servletRequest.getRemoteAddr()));
    }
}
