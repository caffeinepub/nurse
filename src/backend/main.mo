import Map "mo:core/Map";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import List "mo:core/List";
import Text "mo:core/Text";
import Float "mo:core/Float";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Order "mo:core/Order";
import Iter "mo:core/Iter";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  include MixinStorage();

  // Types
  public type Gender = { #male; #female; #other };
  public type BloodSugarUnit = { #mg_dL; #mmol_L };
  public type VitalSign = {
    id : Nat;
    patientId : Nat;
    dateTime : Int;
    bpSystolic : Nat;
    bpDiastolic : Nat;
    bloodSugar : Float;
    bloodSugarUnit : BloodSugarUnit;
    notes : ?Text;
  };

  public type Medication = {
    id : Nat;
    patientId : Nat;
    medicineName : Text;
    dosage : Text;
    frequency : Text;
    timing : [Text];
    startDate : Int;
    endDate : ?Int;
    daysOfWeek : [Text];
    notes : Text;
  };

  public type MedicalHistory = {
    id : Nat;
    patientId : Nat;
    conditionName : Text;
    diagnosisDate : Int;
    status : Text;
    severity : Text;
    notes : Text;
  };

  public type ExpenseCategory = {
    #medication;
    #consultation;
    #tests;
    #hospitalization;
    #other;
  };

  public type PaymentMethod = { #cash; #insurance; #card };

  public type Expense = {
    id : Nat;
    patientId : Nat;
    date : Int;
    category : ExpenseCategory;
    description : Text;
    amount : Float;
    paymentMethod : PaymentMethod;
  };

  public type Settings = {
    unitsSystem : Text;
    dateFormat : Text;
    currencySymbol : Text;
  };

  public type Patient = {
    id : Nat;
    name : Text;
    dateOfBirth : Int;
    gender : Gender;
    height : Float;
    weight : Float;
    bloodGroup : Text;
    contactNumber : Text;
    address : Text;
    emergencyContact : Text;
    photoUrl : Storage.ExternalBlob;
  };

  public type PatientResponse = {
    id : Nat;
    name : Text;
    dateOfBirth : Int;
    gender : Gender;
    height : Float;
    weight : Float;
    bloodGroup : Text;
    contactNumber : Text;
    address : Text;
    emergencyContact : Text;
    photoUrl : Storage.ExternalBlob;
    age : Nat;
    bmi : Float;
  };

  // Persistent storage
  let patients = Map.empty<Nat, Patient>();
  let vitalSigns = Map.empty<Nat, VitalSign>();
  let medications = Map.empty<Nat, Medication>();
  let medicalHistories = Map.empty<Nat, MedicalHistory>();
  let expenses = Map.empty<Nat, Expense>();
  var nextPatientId = 1;
  var nextVitalSignId = 1;
  var nextMedicationId = 1;
  var nextMedicalHistoryId = 1;
  var nextExpenseId = 1;
  var settings : Settings = {
    unitsSystem = "metric";
    dateFormat = "yyyy-MM-dd";
    currencySymbol = "$";
  };

  // Comparison modules
  module Expense {
    public func compareByPatientId(a : Expense, b : Expense) : Order.Order {
      Nat.compare(a.patientId, b.patientId);
    };
  };

  module VitalSign {
    public func compareByPatientId(a : VitalSign, b : VitalSign) : Order.Order {
      Nat.compare(a.patientId, b.patientId);
    };
  };

  module Medication {
    public func compareByPatientId(a : Medication, b : Medication) : Order.Order {
      Nat.compare(a.patientId, b.patientId);
    };
  };

  module MedicalHistory {
    public func compareByPatientId(a : MedicalHistory, b : MedicalHistory) : Order.Order {
      Nat.compare(a.patientId, b.patientId);
    };
  };

  // Helper functions
  func calculateAge(dob : Int) : Nat {
    let dobNanos = dob * 1_000_000;
    let currentTime = Time.now();
    let ageNanos = currentTime - dobNanos;
    let ageSeconds = ageNanos / 1_000_000_000;
    let ageYears = ageSeconds / (365 * 24 * 60 * 60);
    Int.abs(ageYears);
  };

  func calculateBMI(height : Float, weight : Float) : Float {
    weight / (height / 100.0) ** 2;
  };

  // Patient CRUD
  public shared ({ caller }) func createPatient(name : Text, dateOfBirth : Int, gender : Gender, height : Float, weight : Float, bloodGroup : Text, contactNumber : Text, address : Text, emergencyContact : Text, photoUrl : Storage.ExternalBlob) : async Nat {
    let id = nextPatientId;
    let patient : Patient = {
      id;
      name;
      dateOfBirth;
      gender;
      height;
      weight;
      bloodGroup;
      contactNumber;
      address;
      emergencyContact;
      photoUrl;
    };
    patients.add(id, patient);
    nextPatientId += 1;
    id;
  };

  public shared ({ caller }) func updatePatient(id : Nat, name : Text, dateOfBirth : Int, gender : Gender, height : Float, weight : Float, bloodGroup : Text, contactNumber : Text, address : Text, emergencyContact : Text, photoUrl : Storage.ExternalBlob) : async () {
    switch (patients.get(id)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?_) {
        let patient : Patient = {
          id;
          name;
          dateOfBirth;
          gender;
          height;
          weight;
          bloodGroup;
          contactNumber;
          address;
          emergencyContact;
          photoUrl;
        };
        patients.add(id, patient);
      };
    };
  };

  public shared ({ caller }) func deletePatient(id : Nat) : async () {
    if (not patients.containsKey(id)) {
      Runtime.trap("Patient not found");
    };
    patients.remove(id);
  };

  public query ({ caller }) func getPatient(id : Nat) : async PatientResponse {
    switch (patients.get(id)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        {
          id = patient.id;
          name = patient.name;
          dateOfBirth = patient.dateOfBirth;
          gender = patient.gender;
          height = patient.height;
          weight = patient.weight;
          bloodGroup = patient.bloodGroup;
          contactNumber = patient.contactNumber;
          address = patient.address;
          emergencyContact = patient.emergencyContact;
          photoUrl = patient.photoUrl;
          age = calculateAge(patient.dateOfBirth);
          bmi = calculateBMI(patient.height, patient.weight);
        };
      };
    };
  };

  public query ({ caller }) func getAllPatients() : async [PatientResponse] {
    patients.values().toArray().map(
      func(p) {
        {
          id = p.id;
          name = p.name;
          dateOfBirth = p.dateOfBirth;
          gender = p.gender;
          height = p.height;
          weight = p.weight;
          bloodGroup = p.bloodGroup;
          contactNumber = p.contactNumber;
          address = p.address;
          emergencyContact = p.emergencyContact;
          photoUrl = p.photoUrl;
          age = calculateAge(p.dateOfBirth);
          bmi = calculateBMI(p.height, p.weight);
        };
      }
    );
  };

  // VitalSign CRUD
  public shared ({ caller }) func createVitalSign(patientId : Nat, dateTime : Int, bpSystolic : Nat, bpDiastolic : Nat, bloodSugar : Float, bloodSugarUnit : BloodSugarUnit, notes : ?Text) : async Nat {
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let id = nextVitalSignId;
    let vitalSign : VitalSign = {
      id;
      patientId;
      dateTime;
      bpSystolic;
      bpDiastolic;
      bloodSugar;
      bloodSugarUnit;
      notes;
    };
    vitalSigns.add(id, vitalSign);
    nextVitalSignId += 1;
    id;
  };

  public shared ({ caller }) func updateVitalSign(id : Nat, patientId : Nat, dateTime : Int, bpSystolic : Nat, bpDiastolic : Nat, bloodSugar : Float, bloodSugarUnit : BloodSugarUnit, notes : ?Text) : async () {
    if (not vitalSigns.containsKey(id)) {
      Runtime.trap("Vital sign not found");
    };
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let vitalSign : VitalSign = {
      id;
      patientId;
      dateTime;
      bpSystolic;
      bpDiastolic;
      bloodSugar;
      bloodSugarUnit;
      notes;
    };
    vitalSigns.add(id, vitalSign);
  };

  public shared ({ caller }) func deleteVitalSign(id : Nat) : async () {
    if (not vitalSigns.containsKey(id)) {
      Runtime.trap("Vital sign not found");
    };
    vitalSigns.remove(id);
  };

  public query ({ caller }) func getVitalSign(id : Nat) : async VitalSign {
    switch (vitalSigns.get(id)) {
      case (null) { Runtime.trap("Vital sign not found") };
      case (?vitalSign) { vitalSign };
    };
  };

  public query ({ caller }) func getVitalSignsByPatient(patientId : Nat) : async [VitalSign] {
    vitalSigns.values().toArray().filter(
      func(vs) { vs.patientId == patientId }
    );
  };

  public query ({ caller }) func getVitalSignsByPatientAndDateRange(patientId : Nat, startDate : Int, endDate : Int) : async [VitalSign] {
    vitalSigns.values().toArray().filter(
      func(vs) { vs.patientId == patientId and vs.dateTime >= startDate and vs.dateTime <= endDate }
    );
  };

  // Medication CRUD
  public shared ({ caller }) func createMedication(patientId : Nat, medicineName : Text, dosage : Text, frequency : Text, timing : [Text], startDate : Int, endDate : ?Int, daysOfWeek : [Text], notes : Text) : async Nat {
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let id = nextMedicationId;
    let medication : Medication = {
      id;
      patientId;
      medicineName;
      dosage;
      frequency;
      timing;
      startDate;
      endDate;
      daysOfWeek;
      notes;
    };
    medications.add(id, medication);
    nextMedicationId += 1;
    id;
  };

  public shared ({ caller }) func updateMedication(id : Nat, patientId : Nat, medicineName : Text, dosage : Text, frequency : Text, timing : [Text], startDate : Int, endDate : ?Int, daysOfWeek : [Text], notes : Text) : async () {
    if (not medications.containsKey(id)) {
      Runtime.trap("Medication not found");
    };
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let medication : Medication = {
      id;
      patientId;
      medicineName;
      dosage;
      frequency;
      timing;
      startDate;
      endDate;
      daysOfWeek;
      notes;
    };
    medications.add(id, medication);
  };

  public shared ({ caller }) func deleteMedication(id : Nat) : async () {
    if (not medications.containsKey(id)) {
      Runtime.trap("Medication not found");
    };
    medications.remove(id);
  };

  public query ({ caller }) func getMedication(id : Nat) : async Medication {
    switch (medications.get(id)) {
      case (null) { Runtime.trap("Medication not found") };
      case (?medication) { medication };
    };
  };

  public query ({ caller }) func getMedicationsByPatient(patientId : Nat) : async [Medication] {
    medications.values().toArray().filter(
      func(m) { m.patientId == patientId }
    );
  };

  // MedicalHistory CRUD
  public shared ({ caller }) func createMedicalHistory(patientId : Nat, conditionName : Text, diagnosisDate : Int, status : Text, severity : Text, notes : Text) : async Nat {
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let id = nextMedicalHistoryId;
    let medicalHistory : MedicalHistory = {
      id;
      patientId;
      conditionName;
      diagnosisDate;
      status;
      severity;
      notes;
    };
    medicalHistories.add(id, medicalHistory);
    nextMedicalHistoryId += 1;
    id;
  };

  public shared ({ caller }) func updateMedicalHistory(id : Nat, patientId : Nat, conditionName : Text, diagnosisDate : Int, status : Text, severity : Text, notes : Text) : async () {
    if (not medicalHistories.containsKey(id)) {
      Runtime.trap("Medical history not found");
    };
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let medicalHistory : MedicalHistory = {
      id;
      patientId;
      conditionName;
      diagnosisDate;
      status;
      severity;
      notes;
    };
    medicalHistories.add(id, medicalHistory);
  };

  public shared ({ caller }) func deleteMedicalHistory(id : Nat) : async () {
    if (not medicalHistories.containsKey(id)) {
      Runtime.trap("Medical history not found");
    };
    medicalHistories.remove(id);
  };

  public query ({ caller }) func getMedicalHistory(id : Nat) : async MedicalHistory {
    switch (medicalHistories.get(id)) {
      case (null) { Runtime.trap("Medical history not found") };
      case (?medicalHistory) { medicalHistory };
    };
  };

  public query ({ caller }) func getMedicalHistoriesByPatient(patientId : Nat) : async [MedicalHistory] {
    medicalHistories.values().toArray().filter(
      func(mh) { mh.patientId == patientId }
    );
  };

  // Expense CRUD
  public shared ({ caller }) func createExpense(patientId : Nat, date : Int, category : ExpenseCategory, description : Text, amount : Float, paymentMethod : PaymentMethod) : async Nat {
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let id = nextExpenseId;
    let expense : Expense = {
      id;
      patientId;
      date;
      category;
      description;
      amount;
      paymentMethod;
    };
    expenses.add(id, expense);
    nextExpenseId += 1;
    id;
  };

  public shared ({ caller }) func updateExpense(id : Nat, patientId : Nat, date : Int, category : ExpenseCategory, description : Text, amount : Float, paymentMethod : PaymentMethod) : async () {
    if (not expenses.containsKey(id)) {
      Runtime.trap("Expense not found");
    };
    if (not patients.containsKey(patientId)) {
      Runtime.trap("Patient not found");
    };
    let expense : Expense = {
      id;
      patientId;
      date;
      category;
      description;
      amount;
      paymentMethod;
    };
    expenses.add(id, expense);
  };

  public shared ({ caller }) func deleteExpense(id : Nat) : async () {
    if (not expenses.containsKey(id)) {
      Runtime.trap("Expense not found");
    };
    expenses.remove(id);
  };

  public query ({ caller }) func getExpense(id : Nat) : async Expense {
    switch (expenses.get(id)) {
      case (null) { Runtime.trap("Expense not found") };
      case (?expense) { expense };
    };
  };

  public query ({ caller }) func getExpensesByPatient(patientId : Nat) : async [Expense] {
    expenses.values().toArray().filter(
      func(e) { e.patientId == patientId }
    );
  };

  public query ({ caller }) func getExpensesByPatientAndDateRange(patientId : Nat, startDate : Int, endDate : Int) : async [Expense] {
    expenses.values().toArray().filter(
      func(e) { e.patientId == patientId and e.date >= startDate and e.date <= endDate }
    );
  };

  // Settings
  public shared ({ caller }) func updateSettings(unitsSystem : Text, dateFormat : Text, currencySymbol : Text) : async () {
    settings := {
      unitsSystem;
      dateFormat;
      currencySymbol;
    };
  };

  public query ({ caller }) func getSettings() : async Settings {
    settings;
  };
};
