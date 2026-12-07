package com.medremind.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "medicine")
public class Medicine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 80)
    private String strength;

    @Column(name = "tablets_per_dose", nullable = false)
    private int tabletsPerDose;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "tablets_in_stock", nullable = false)
    private int tabletsInStock;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "schedule_effective_from", nullable = false)
    private LocalDateTime scheduleEffectiveFrom;

    @Column(name = "low_stock_notified_at")
    private LocalDateTime lowStockNotifiedAt;

    @Version
    @Column(nullable = false)
    private long version;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "medicine", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("doseTime ASC")
    private List<MedicineScheduleTime> scheduleTimes = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Patient getPatient() { return patient; }
    public void setPatient(Patient patient) { this.patient = patient; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getStrength() { return strength; }
    public void setStrength(String strength) { this.strength = strength; }

    public int getTabletsPerDose() { return tabletsPerDose; }
    public void setTabletsPerDose(int tabletsPerDose) { this.tabletsPerDose = tabletsPerDose; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }

    public int getTabletsInStock() { return tabletsInStock; }
    public void setTabletsInStock(int tabletsInStock) { this.tabletsInStock = tabletsInStock; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public LocalDateTime getScheduleEffectiveFrom() { return scheduleEffectiveFrom; }
    public void setScheduleEffectiveFrom(LocalDateTime scheduleEffectiveFrom) { this.scheduleEffectiveFrom = scheduleEffectiveFrom; }

    public LocalDateTime getLowStockNotifiedAt() { return lowStockNotifiedAt; }
    public void setLowStockNotifiedAt(LocalDateTime lowStockNotifiedAt) { this.lowStockNotifiedAt = lowStockNotifiedAt; }

    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public List<MedicineScheduleTime> getScheduleTimes() { return scheduleTimes; }
    public void setScheduleTimes(List<MedicineScheduleTime> scheduleTimes) { this.scheduleTimes = scheduleTimes; }
}
