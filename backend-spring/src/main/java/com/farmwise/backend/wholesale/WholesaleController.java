package com.farmwise.backend.wholesale;

import com.farmwise.backend.common.PagedResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.OrderResponse;
import com.farmwise.backend.marketplace.MarketplaceDtos.ProductResponse;
import com.farmwise.backend.marketplace.MarketplaceService;
import com.farmwise.backend.wholesale.WholesaleDtos.AcceptQuotationRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.CreateQuotationRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.FarmerQuoteRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.QuotationMessageRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.QuotationResponse;
import com.farmwise.backend.wholesale.WholesaleDtos.RecurringOrderRequest;
import com.farmwise.backend.wholesale.WholesaleDtos.RecurringOrderResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Wholesale B2B", description = "Bulk marketplace, RFQ quotations, negotiation, PO conversion, invoices, and recurring orders")
public class WholesaleController {

    private final WholesaleService wholesaleService;
    private final MarketplaceService marketplaceService;

    public WholesaleController(WholesaleService wholesaleService, MarketplaceService marketplaceService) {
        this.wholesaleService = wholesaleService;
        this.marketplaceService = marketplaceService;
    }

    @GetMapping("/wholesale/products")
    @Operation(summary = "Browse wholesale-eligible direct farmer & bulk products")
    public ResponseEntity<PagedResponse<ProductResponse>> wholesaleCatalog(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String district,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(marketplaceService.listPublicProducts(
                null, q, "FARMER", null, district, null, null, null, null, null, "newest", page, size));
    }

    @PostMapping("/quotations")
    @PreAuthorize("hasAnyRole('WHOLESALE_BUYER','BUYER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Submit a wholesale Request for Quotation (RFQ) to a farmer")
    public ResponseEntity<QuotationResponse> createQuotation(@Valid @RequestBody CreateQuotationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(wholesaleService.createQuotation(request));
    }

    @GetMapping("/quotations")
    @Operation(summary = "List wholesale quotations for the current user (buyer, farmer, or admin)")
    public ResponseEntity<List<QuotationResponse>> myQuotations() {
        return ResponseEntity.ok(wholesaleService.listMyQuotations());
    }

    @GetMapping("/quotations/{id}")
    @Operation(summary = "Get full wholesale quotation and negotiation thread")
    public ResponseEntity<QuotationResponse> getQuotation(@PathVariable UUID id) {
        return ResponseEntity.ok(wholesaleService.getQuotation(id));
    }

    @PostMapping("/quotations/{id}/messages")
    @Operation(summary = "Post a negotiation counter-offer message on a quotation")
    public ResponseEntity<QuotationResponse> postMessage(
            @PathVariable UUID id, @Valid @RequestBody QuotationMessageRequest request) {
        return ResponseEntity.ok(wholesaleService.addMessage(id, request));
    }

    @PatchMapping("/quotations/{id}/quote")
    @PreAuthorize("hasAnyRole('FARMER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Farmer submits quoted unit prices on an RFQ")
    public ResponseEntity<QuotationResponse> submitFarmerQuote(
            @PathVariable UUID id, @Valid @RequestBody FarmerQuoteRequest request) {
        return ResponseEntity.ok(wholesaleService.farmerSendQuote(id, request));
    }

    @PostMapping("/quotations/{id}/accept")
    @PreAuthorize("hasAnyRole('WHOLESALE_BUYER','BUYER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Accept quotation and convert directly to a split purchase order")
    public ResponseEntity<OrderResponse> acceptQuotation(
            @PathVariable UUID id, @Valid @RequestBody AcceptQuotationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(wholesaleService.acceptAndConvertToOrder(id, request));
    }

    @GetMapping("/quotations/{id}/invoice")
    @Operation(summary = "Download business invoice PDF for a wholesale quotation")
    public ResponseEntity<byte[]> invoicePdf(@PathVariable UUID id) {
        byte[] pdf = wholesaleService.generateInvoicePdf(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename("farmwise-wholesale-invoice-" + id + ".pdf").build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }

    @GetMapping("/wholesale/recurring")
    @Operation(summary = "List recurring wholesale purchase schedules")
    public ResponseEntity<List<RecurringOrderResponse>> listRecurring() {
        return ResponseEntity.ok(wholesaleService.listRecurring());
    }

    @PostMapping("/wholesale/recurring")
    @PreAuthorize("hasAnyRole('WHOLESALE_BUYER','BUYER','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Create a recurring bulk produce supply schedule")
    public ResponseEntity<RecurringOrderResponse> createRecurring(@Valid @RequestBody RecurringOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(wholesaleService.createRecurring(request));
    }

    @PatchMapping("/wholesale/recurring/{id}/status")
    @Operation(summary = "Pause, resume, or cancel a recurring purchase schedule")
    public ResponseEntity<RecurringOrderResponse> updateRecurringStatus(
            @PathVariable UUID id, @RequestBody Map<String, String> payload) {
        return ResponseEntity.ok(wholesaleService.updateRecurringStatus(
                id, payload.getOrDefault("status", "PAUSED")));
    }
}
