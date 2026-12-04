package com.farmwise.backend.recommendation;

import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.recommendation.RecommendationDtos.AgronomyProfileSummary;
import com.farmwise.backend.recommendation.RecommendationDtos.RecommendationCompareResponse;
import com.farmwise.backend.recommendation.RecommendationDtos.RecommendationRequest;
import com.farmwise.backend.recommendation.RecommendationDtos.RecommendationResponse;
import com.farmwise.backend.recommendation.RecommendationDtos.WeatherRefreshResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/recommendations")
@Tag(name = "Crop Recommendation Center", description = "Explainable multi-factor crop recommendations, reports, and comparisons")
public class CropRecommendationController {

    private final CropRecommendationService recommendationService;

    public CropRecommendationController(CropRecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @GetMapping("/profiles")
    @Operation(summary = "List reference crop agronomy profiles supported by the engine")
    public ResponseEntity<List<AgronomyProfileSummary>> profiles() {
        return ResponseEntity.ok(recommendationService.listAgronomyProfiles());
    }

    @PostMapping
    @Operation(summary = "Generate top-5 explainable crop recommendations for land, soil, water, season, and budget")
    public ResponseEntity<RecommendationResponse> generate(@Valid @RequestBody RecommendationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recommendationService.generateRecommendation(request));
    }

    @GetMapping
    @Operation(summary = "List saved crop recommendation runs for the current farmer")
    public ResponseEntity<List<RecommendationResponse>> listMine() {
        return ResponseEntity.ok(recommendationService.listMyRecommendations());
    }

    @GetMapping("/compare")
    @Operation(summary = "Compare 2 to 4 saved recommendation runs side by side")
    public ResponseEntity<RecommendationCompareResponse> compare(@RequestParam List<UUID> ids) {
        return ResponseEntity.ok(recommendationService.compareRecommendations(ids));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a saved crop recommendation report")
    public ResponseEntity<RecommendationResponse> getOne(@PathVariable UUID id) {
        return ResponseEntity.ok(recommendationService.getRecommendation(id));
    }

    @PostMapping("/{id}/refresh-weather")
    @Operation(summary = "Re-evaluate a saved recommendation against current live Open-Meteo weather changes")
    public ResponseEntity<WeatherRefreshResponse> refreshWeather(@PathVariable UUID id) {
        return ResponseEntity.ok(recommendationService.refreshWeatherAndReevaluate(id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a saved crop recommendation report")
    public ResponseEntity<MessageResponse> delete(@PathVariable UUID id) {
        return ResponseEntity.ok(recommendationService.deleteRecommendation(id));
    }

    @GetMapping("/{id}/export")
    @Operation(summary = "Download crop recommendation report as PDF or CSV")
    public ResponseEntity<byte[]> export(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "PDF") String format) {
        byte[] bytes = recommendationService.exportRecommendation(id, format);
        boolean csv = "CSV".equalsIgnoreCase(format);
        String filename = "farmwise-crop-recommendation-" + id + (csv ? ".csv" : ".pdf");
        MediaType mediaType = csv ? MediaType.parseMediaType("text/csv") : MediaType.APPLICATION_PDF;
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}
