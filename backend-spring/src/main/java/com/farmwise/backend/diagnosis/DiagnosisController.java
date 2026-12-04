package com.farmwise.backend.diagnosis;

import com.farmwise.backend.common.MessageResponse;
import com.farmwise.backend.diagnosis.DiagnosisDtos.DiagnosisResponse;
import com.farmwise.backend.diagnosis.DiagnosisDtos.DiagnosisUrlRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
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
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/diagnosis")
@Tag(name = "AI Crop Doctor", description = "Leaf/crop image upload validation, disease detection adapter, and diagnostic safety guidance")
public class DiagnosisController {

    private final DiagnosisService diagnosisService;

    public DiagnosisController(DiagnosisService diagnosisService) {
        this.diagnosisService = diagnosisService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload crop photo for AI Crop Doctor screening")
    public ResponseEntity<DiagnosisResponse> diagnoseUpload(
            @RequestParam("cropName") String cropName,
            @RequestParam(value = "farmId", required = false) UUID farmId,
            @RequestParam(value = "farmCropId", required = false) UUID farmCropId,
            @RequestParam(value = "symptomsNote", required = false) String symptomsNote,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(diagnosisService.diagnoseUpload(cropName, farmId, farmCropId, symptomsNote, file));
    }

    @PostMapping("/analyze")
    @Operation(summary = "Analyze pre-uploaded image metadata/URL in AI Crop Doctor")
    public ResponseEntity<DiagnosisResponse> diagnoseByUrl(@Valid @RequestBody DiagnosisUrlRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(diagnosisService.diagnoseByUrl(request));
    }

    @GetMapping
    @Operation(summary = "List crop diagnosis history for authenticated farmer")
    public ResponseEntity<List<DiagnosisResponse>> listMine() {
        return ResponseEntity.ok(diagnosisService.listMine());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a crop diagnosis detail record")
    public ResponseEntity<DiagnosisResponse> getOne(@PathVariable UUID id) {
        return ResponseEntity.ok(diagnosisService.getOne(id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a crop diagnosis record")
    public ResponseEntity<MessageResponse> delete(@PathVariable UUID id) {
        return ResponseEntity.ok(diagnosisService.delete(id));
    }
}
