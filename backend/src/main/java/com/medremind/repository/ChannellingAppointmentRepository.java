package com.medremind.repository;

import com.medremind.domain.ChannellingAppointment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ChannellingAppointmentRepository extends JpaRepository<ChannellingAppointment, Long> {

    List<ChannellingAppointment> findAllByPatientIdAndPatientAccountIdOrderByAppointmentAtAsc(Long patientId, Long accountId);

    Optional<ChannellingAppointment> findByIdAndPatientIdAndPatientAccountId(Long id, Long patientId, Long accountId);

    Optional<ChannellingAppointment> findFirstByPatientIdAndPatientAccountIdAndAppointmentAtGreaterThanEqualOrderByAppointmentAtAsc(
            Long patientId, Long accountId, LocalDateTime from);

    @EntityGraph(attributePaths = {"patient", "patient.account"})
    @Query("""
            SELECT c FROM ChannellingAppointment c
            WHERE c.remindedAt IS NULL
              AND c.appointmentAt >= :startOfTomorrow
              AND c.appointmentAt < :endOfTomorrow
            """)
    List<ChannellingAppointment> findTomorrowUnreminded(LocalDateTime startOfTomorrow, LocalDateTime endOfTomorrow);

    List<ChannellingAppointment> findAllByPatientAccountIdOrderByAppointmentAtAsc(Long accountId);
}
