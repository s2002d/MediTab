package com.medremind.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medremind.domain.ChannellingAppointment;
import com.medremind.domain.MedicalReport;
import com.medremind.domain.Patient;
import com.medremind.dto.ReportDtos.*;
import com.medremind.exception.ApiException;
import com.medremind.repository.ChannellingAppointmentRepository;
import com.medremind.repository.MedicalReportRepository;
import com.medremind.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Set;

@Service
public class ReportService {

    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final MedicalReportRepository reportRepository;
    private final PatientRepository patientRepository;
    private final ChannellingAppointmentRepository channellingRepository;
    private final PatientService patientService;
    private final ClaudeReportExtractor claudeReportExtractor;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public ReportService(
            MedicalReportRepository reportRepository,
            PatientRepository patientRepository,
            ChannellingAppointmentRepository channellingRepository,
            PatientService patientService,
            ClaudeReportExtractor claudeReportExtractor,
            ObjectMapper objectMapper,
            Clock clock
    ) {
        this.reportRepository = reportRepository;
        this.patientRepository = patientRepository;
        this.channellingRepository = channellingRepository;
        this.patientService = patientService;
        this.claudeReportExtractor = claudeReportExtractor;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    public ExtractReportResponse extractReport(Long accountId, Long patientId, boolean consent, MultipartFile file) {
        if (!consent) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Explicit consent is required before uploading a medical report.");
        }
        patientService.requirePatient(accountId, patientId);
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a report file to upload.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "Report file must be 5 MB or smaller.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not read the uploaded file.");
        }

        String mediaType = detectAndValidateMediaType(bytes, file.getContentType(), file.getOriginalFilename());
        ExtractedReportData extracted = claudeReportExtractor.extract(bytes, mediaType);
        String filename = sanitizeFilename(file.getOriginalFilename());
        return new ExtractReportResponse(filename, mediaType, extracted);
    }

    @Transactional
    public ReportResponse confirmAndSave(Long accountId, Long patientId, ConfirmReportRequest request) {
        Patient patient = patientService.requirePatient(accountId, patientId);
        LocalDateTime now = LocalDateTime.now(clock);
        ExtractedReportData data = request.extracted();

        String json;
        try {
            json = objectMapper.writeValueAsString(data);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not serialize report data.");
        }

        MedicalReport report = new MedicalReport();
        report.setPatient(patient);
        report.setReportDate(parseDateOrNull(data.reportDate()));
        report.setDoctor(trimToNull(data.doctor()));
        report.setHospital(trimToNull(data.hospital()));
        report.setSummary(trimToNull(data.summary()));
        report.setExtractedData(json);
        report.setOriginalFilename(sanitizeFilename(request.originalFilename()));
        report.setContentType(request.contentType());
        report.setCreatedAt(now);
        MedicalReport saved = reportRepository.save(report);

        if (request.applyProfileUpdates()) {
            applyPatientProfileUpdates(patient, data, now);
        }
        if (request.createNextVisit()) {
            createNextVisitIfPresent(patient, data, now);
        }

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> listReports(Long accountId, Long patientId) {
        patientService.requirePatient(accountId, patientId);
        return reportRepository.findAllByPatientIdAndPatientAccountIdOrderByCreatedAtDesc(patientId, accountId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReportResponse getReport(Long accountId, Long patientId, Long reportId) {
        MedicalReport report = reportRepository.findByIdAndPatientIdAndPatientAccountId(reportId, patientId, accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Medical report not found."));
        return toResponse(report);
    }

    public ReportResponse toResponse(MedicalReport report) {
        ExtractedReportData parsed;
        try {
            parsed = objectMapper.readValue(report.getExtractedData(), ExtractedReportData.class);
        } catch (Exception ex) {
            parsed = new ExtractedReportData(
                    null, null, null, null, null, List.of(), List.of(),
                    report.getReportDate() != null ? report.getReportDate().toString() : null,
                    null, report.getDoctor(), report.getHospital(), report.getSummary()
            );
        }
        return new ReportResponse(
                report.getId(),
                report.getPatient().getId(),
                report.getReportDate(),
                report.getDoctor(),
                report.getHospital(),
                report.getSummary(),
                report.getOriginalFilename(),
                report.getContentType(),
                parsed,
                report.getCreatedAt()
        );
    }

    private void applyPatientProfileUpdates(Patient patient, ExtractedReportData data, LocalDateTime now) {
        LocalDate dob = parseDateOrNull(data.dateOfBirth());
        if (dob != null) {
            patient.setDateOfBirth(dob);
        }
        if (trimToNull(data.bloodGroup()) != null) {
            patient.setBloodGroup(trimToNull(data.bloodGroup()));
        }
        if (trimToNull(data.allergies()) != null) {
            patient.setAllergies(trimToNull(data.allergies()));
        }
        if (trimToNull(data.conditions()) != null) {
            patient.setConditions(trimToNull(data.conditions()));
        }
        patient.setUpdatedAt(now);
        patientRepository.save(patient);
    }

    private void createNextVisitIfPresent(Patient patient, ExtractedReportData data, LocalDateTime now) {
        LocalDate nextVisit = parseDateOrNull(data.nextVisitDate());
        if (nextVisit == null) {
            return;
        }
        ChannellingAppointment appt = new ChannellingAppointment();
        appt.setPatient(patient);
        appt.setDoctor(trimToNull(data.doctor()) != null ? trimToNull(data.doctor()) : "Consultant");
        appt.setHospital(trimToNull(data.hospital()) != null ? trimToNull(data.hospital()) : "Clinic");
        appt.setAppointmentAt(LocalDateTime.of(nextVisit, LocalTime.of(9, 0)));
        appt.setNotes("Added from medical report");
        appt.setCreatedAt(now);
        appt.setUpdatedAt(now);
        channellingRepository.save(appt);
    }

    private String detectAndValidateMediaType(byte[] bytes, String declaredType, String filename) {
        if (bytes.length >= 4 && bytes[0] == 0x25 && bytes[1] == 0x50 && bytes[2] == 0x44 && bytes[3] == 0x46) {
            return "application/pdf";
        }
        if (bytes.length >= 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8 && (bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47) {
            return "image/png";
        }
        if (bytes.length >= 12 && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        if (declaredType != null && ALLOWED_MIME_TYPES.contains(declaredType)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File contents do not match an allowed PDF, JPG, PNG, or WebP document.");
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Only PDF, JPG, PNG, or WebP files up to 5 MB are supported.");
    }

    private LocalDate parseDateOrNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (DateTimeParseException ex) {
            return null;
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String sanitizeFilename(String name) {
        if (name == null || name.isBlank()) {
            return "report";
        }
        String base = name.replace("\\", "/");
        int idx = base.lastIndexOf('/');
        if (idx >= 0) {
            base = base.substring(idx + 1);
        }
        return base.length() > 200 ? base.substring(0, 200) : base;
    }
}
