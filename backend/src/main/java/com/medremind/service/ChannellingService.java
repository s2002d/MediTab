package com.medremind.service;

import com.medremind.domain.ChannellingAppointment;
import com.medremind.domain.Patient;
import com.medremind.dto.ChannellingDtos.ChannellingRequest;
import com.medremind.dto.ChannellingDtos.ChannellingResponse;
import com.medremind.exception.ApiException;
import com.medremind.repository.ChannellingAppointmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class ChannellingService {

    private final ChannellingAppointmentRepository channellingRepository;
    private final PatientService patientService;
    private final Clock clock;

    public ChannellingService(
            ChannellingAppointmentRepository channellingRepository,
            PatientService patientService,
            Clock clock
    ) {
        this.channellingRepository = channellingRepository;
        this.patientService = patientService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ChannellingResponse> listAppointments(Long accountId, Long patientId) {
        patientService.requirePatient(accountId, patientId);
        return channellingRepository.findAllByPatientIdAndPatientAccountIdOrderByAppointmentAtAsc(patientId, accountId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ChannellingResponse createAppointment(Long accountId, Long patientId, ChannellingRequest request) {
        Patient patient = patientService.requirePatient(accountId, patientId);
        LocalDateTime now = LocalDateTime.now(clock);
        ChannellingAppointment appt = new ChannellingAppointment();
        appt.setPatient(patient);
        applyFields(appt, request);
        appt.setCreatedAt(now);
        appt.setUpdatedAt(now);
        return toResponse(channellingRepository.save(appt));
    }

    @Transactional
    public ChannellingResponse updateAppointment(
            Long accountId, Long patientId, Long appointmentId, ChannellingRequest request) {
        ChannellingAppointment appt = channellingRepository
                .findByIdAndPatientIdAndPatientAccountId(appointmentId, patientId, accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Channelling appointment not found."));
        if (!appt.getAppointmentAt().toLocalDate().equals(request.appointmentAt().toLocalDate())) {
            appt.setRemindedAt(null);
        }
        applyFields(appt, request);
        appt.setUpdatedAt(LocalDateTime.now(clock));
        return toResponse(channellingRepository.save(appt));
    }

    @Transactional
    public void deleteAppointment(Long accountId, Long patientId, Long appointmentId) {
        ChannellingAppointment appt = channellingRepository
                .findByIdAndPatientIdAndPatientAccountId(appointmentId, patientId, accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Channelling appointment not found."));
        channellingRepository.delete(appt);
    }

    public ChannellingResponse toResponse(ChannellingAppointment appt) {
        return new ChannellingResponse(
                appt.getId(),
                appt.getPatient().getId(),
                appt.getDoctor(),
                appt.getHospital(),
                appt.getAppointmentAt(),
                appt.getNotes(),
                appt.getRemindedAt() != null
        );
    }

    private void applyFields(ChannellingAppointment appt, ChannellingRequest request) {
        appt.setDoctor(request.doctor().trim());
        appt.setHospital(request.hospital().trim());
        appt.setAppointmentAt(request.appointmentAt());
        appt.setNotes(request.notes() == null || request.notes().isBlank() ? null : request.notes().trim());
    }
}
