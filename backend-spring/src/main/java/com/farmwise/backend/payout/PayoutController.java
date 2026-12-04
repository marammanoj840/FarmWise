package com.farmwise.backend.payout;

import com.farmwise.backend.payout.PayoutDtos.CreatePayoutRequest;
import com.farmwise.backend.payout.PayoutDtos.CreateRefundRequest;
import com.farmwise.backend.payout.PayoutDtos.FarmerEarningsSummaryResponse;
import com.farmwise.backend.payout.PayoutDtos.PaymentTransactionResponse;
import com.farmwise.backend.payout.PayoutDtos.PayoutResponse;
import com.farmwise.backend.payout.PayoutDtos.RefundResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Earnings, Payouts & Refunds", description = "Transparent seller earnings, platform commission ledger, settlements, and refunds")
public class PayoutController {

    private final PayoutService payoutService;

    public PayoutController(PayoutService payoutService) {
        this.payoutService = payoutService;
    }

    @GetMapping("/farmer/earnings")
    @PreAuthorize("hasAnyRole('FARMER','SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "View authenticated seller gross sales, commissions, and net earnings")
    public ResponseEntity<FarmerEarningsSummaryResponse> myEarnings() {
        return ResponseEntity.ok(payoutService.getMyEarnings());
    }

    @GetMapping("/farmer/payouts")
    @PreAuthorize("hasAnyRole('FARMER','SUPPLIER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "View settlement payout history for authenticated seller")
    public ResponseEntity<List<PayoutResponse>> myPayouts() {
        return ResponseEntity.ok(payoutService.getMyPayouts());
    }

    @GetMapping("/admin/payouts")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all seller payouts")
    public ResponseEntity<List<PayoutResponse>> allPayouts() {
        return ResponseEntity.ok(payoutService.listAllPayouts());
    }

    @PostMapping("/admin/payouts")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Settle pending earnings into a payout record")
    public ResponseEntity<PayoutResponse> settlePayout(
            @Valid @RequestBody CreatePayoutRequest request,
            HttpServletRequest servletRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(payoutService.settleSellerPayout(request, servletRequest.getRemoteAddr()));
    }

    @GetMapping("/admin/payments")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all marketplace payment transactions")
    public ResponseEntity<List<PaymentTransactionResponse>> listPayments() {
        return ResponseEntity.ok(payoutService.listPayments());
    }

    @GetMapping("/admin/refunds")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all processed refunds")
    public ResponseEntity<List<RefundResponse>> listRefunds() {
        return ResponseEntity.ok(payoutService.listRefunds());
    }

    @PostMapping("/admin/refunds")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Issue a refund against an order")
    public ResponseEntity<RefundResponse> issueRefund(
            @Valid @RequestBody CreateRefundRequest request,
            HttpServletRequest servletRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(payoutService.issueRefund(request, servletRequest.getRemoteAddr()));
    }
}
