package com.medremind.domain;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "medicine_schedule_time")
public class MedicineScheduleTime {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "medicine_id", nullable = false)
    private Medicine medicine;

    @Column(name = "dose_time", nullable = false)
    private LocalTime doseTime;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Medicine getMedicine() { return medicine; }
    public void setMedicine(Medicine medicine) { this.medicine = medicine; }

    public LocalTime getDoseTime() { return doseTime; }
    public void setDoseTime(LocalTime doseTime) { this.doseTime = doseTime; }
}
