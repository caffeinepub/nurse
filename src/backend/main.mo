import Array "mo:core/Array";
import Map "mo:core/Map";
import Time "mo:core/Time";
import Float "mo:core/Float";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import Runtime "mo:core/Runtime";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  // User Profile Type
  public type UserProfile = {
    name : Text;
    email : Text;
    role : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  // User Profile Functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // NEW: Admin get all user principals
  public query ({ caller }) func getAllUserPrincipals() : async [Principal] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all user principals");
    };
    userProfiles.keys().toArray();
  };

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

  // NEW: StatusPost type
  public type StatusPost = {
    id : Nat;
    patientId : Nat;
    content : Text;
    postedAt : Int;
    postedByUsername : Text;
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
    owner : ?Principal;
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
  var nextStatusPostId = 1; // Added for status posts
  var settings : Settings = {
    unitsSystem = "metric";
    dateFormat = "yyyy-MM-dd";
    currencySymbol = "$";
  };

  // NEW: StatusPost persistent storage
  let statusPosts = Map.empty<Nat, StatusPost>(); // Added for status posts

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

  func patientToResponse(patient : Patient) : PatientResponse {
    let p = patient;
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
  };

  // Patient ownership check
  func isPatientOwner(patient : Patient, caller : Principal) : Bool {
    switch (patient.owner) {
      case (null) { AccessControl.isAdmin(accessControlState, caller) };
      case (?owner) { owner == caller or AccessControl.isAdmin(accessControlState, caller) };
    };
  };

  // Patient CRUD
  public shared ({ caller }) func createPatient(name : Text, dateOfBirth : Int, gender : Gender, height : Float, weight : Float, bloodGroup : Text, contactNumber : Text, address : Text, emergencyContact : Text, photoUrl : Storage.ExternalBlob) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create patients");
    };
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
      owner = ?caller;
    };
    patients.add(id, patient);
    nextPatientId += 1;
    id;
  };

  public shared ({ caller }) func updatePatient(id : Nat, name : Text, dateOfBirth : Int, gender : Gender, height : Float, weight : Float, bloodGroup : Text, contactNumber : Text, address : Text, emergencyContact : Text, photoUrl : Storage.ExternalBlob) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update patients");
    };
    switch (patients.get(id)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?existing) {
        if (not isPatientOwner(existing, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can update patient");
        };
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
          owner = existing.owner;
        };
        patients.add(id, patient);
      };
    };
  };

  public shared ({ caller }) func deletePatient(id : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete patients");
    };
    switch (patients.get(id)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can delete patient");
        };
        patients.remove(id);
      };
    };
  };

  public query ({ caller }) func getPatient(id : Nat) : async PatientResponse {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view patients");
    };
    switch (patients.get(id)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view patient");
        };
        patientToResponse(patient);
      };
    };
  };

  public query ({ caller }) func getMyPatients() : async [PatientResponse] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view their patients");
    };
    patients.values().toArray().filter(
      func(p) { isPatientOwner(p, caller) }
    ).map(patientToResponse);
  };

  public query ({ caller }) func getAllPatientsAdmin() : async [PatientResponse] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all patients");
    };
    patients.values().toArray().map(patientToResponse);
  };

  // VitalSign CRUD
  public shared ({ caller }) func createVitalSign(patientId : Nat, dateTime : Int, bpSystolic : Nat, bpDiastolic : Nat, bloodSugar : Float, bloodSugarUnit : BloodSugarUnit, notes : ?Text) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create vital signs");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can create vital sign");
        };
      };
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
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update vital signs");
    };
    switch (vitalSigns.get(id)) {
      case (null) { Runtime.trap("Vital sign not found") };
      case (_existing) {
        switch (patients.get(patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can update vital sign");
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
        };
      };
    };
  };

  public shared ({ caller }) func deleteVitalSign(id : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete vital signs");
    };
    switch (vitalSigns.get(id)) {
      case (null) { Runtime.trap("Vital sign not found") };
      case (?vitalSign) {
        switch (patients.get(vitalSign.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can delete vital sign");
            };
            vitalSigns.remove(id);
          };
        };
      };
    };
  };

  public query ({ caller }) func getVitalSign(id : Nat) : async VitalSign {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view vital signs");
    };
    switch (vitalSigns.get(id)) {
      case (null) { Runtime.trap("Vital sign not found") };
      case (?vitalSign) {
        switch (patients.get(vitalSign.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can view vital sign");
            };
            return vitalSign;
          };
        };
      };
    };
  };

  public query ({ caller }) func getVitalSignsByPatient(patientId : Nat) : async [VitalSign] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view vital signs");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view vital signs");
        };
      };
    };
    vitalSigns.values().toArray().filter(
      func(vs) { vs.patientId == patientId }
    );
  };

  public query ({ caller }) func getVitalSignsByPatientAndDateRange(patientId : Nat, startDate : Int, endDate : Int) : async [VitalSign] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view vital signs");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view vital signs");
        };
      };
    };
    vitalSigns.values().toArray().filter(
      func(vs) { vs.patientId == patientId and vs.dateTime >= startDate and vs.dateTime <= endDate }
    );
  };

  // Medication CRUD
  public shared ({ caller }) func createMedication(patientId : Nat, medicineName : Text, dosage : Text, frequency : Text, timing : [Text], startDate : Int, endDate : ?Int, daysOfWeek : [Text], notes : Text) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create medications");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can create medication");
        };
      };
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
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update medications");
    };
    switch (medications.get(id)) {
      case (null) { Runtime.trap("Medication not found") };
      case (_existing) {
        switch (patients.get(patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can update medication");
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
        };
      };
    };
  };

  public shared ({ caller }) func deleteMedication(id : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete medications");
    };
    switch (medications.get(id)) {
      case (null) { Runtime.trap("Medication not found") };
      case (?medication) {
        switch (patients.get(medication.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can delete medication");
            };
            medications.remove(id);
          };
        };
      };
    };
  };

  public query ({ caller }) func getMedication(id : Nat) : async Medication {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view medications");
    };
    switch (medications.get(id)) {
      case (null) { Runtime.trap("Medication not found") };
      case (?medication) {
        switch (patients.get(medication.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can view medication");
            };
            medication;
          };
        };
      };
    };
  };

  public query ({ caller }) func getMedicationsByPatient(patientId : Nat) : async [Medication] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view medications");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view medications");
        };
      };
    };
    medications.values().toArray().filter(
      func(m) { m.patientId == patientId }
    );
  };

  // MedicalHistory CRUD
  public shared ({ caller }) func createMedicalHistory(patientId : Nat, conditionName : Text, diagnosisDate : Int, status : Text, severity : Text, notes : Text) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create medical history");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can create medical history");
        };
      };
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
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update medical history");
    };
    switch (medicalHistories.get(id)) {
      case (null) { Runtime.trap("Medical history not found") };
      case (_existing) {
        switch (patients.get(patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can update medical history");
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
        };
      };
    };
  };

  public shared ({ caller }) func deleteMedicalHistory(id : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete medical history");
    };
    switch (medicalHistories.get(id)) {
      case (null) { Runtime.trap("Medical history not found") };
      case (?medicalHistory) {
        switch (patients.get(medicalHistory.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can delete medical history");
            };
            medicalHistories.remove(id);
          };
        };
      };
    };
  };

  public query ({ caller }) func getMedicalHistory(id : Nat) : async MedicalHistory {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view medical history");
    };
    switch (medicalHistories.get(id)) {
      case (null) { Runtime.trap("Medical history not found") };
      case (?medicalHistory) {
        switch (patients.get(medicalHistory.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can view medical history");
            };
            medicalHistory;
          };
        };
      };
    };
  };

  public query ({ caller }) func getMedicalHistoriesByPatient(patientId : Nat) : async [MedicalHistory] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view medical histories");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view medical histories");
        };
      };
    };
    medicalHistories.values().toArray().filter(
      func(mh) { mh.patientId == patientId }
    );
  };

  // Expense CRUD
  public shared ({ caller }) func createExpense(patientId : Nat, date : Int, category : ExpenseCategory, description : Text, amount : Float, paymentMethod : PaymentMethod) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create expenses");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can create expense");
        };
      };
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
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update expenses");
    };
    switch (expenses.get(id)) {
      case (null) { Runtime.trap("Expense not found") };
      case (_existing) {
        switch (patients.get(patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can update expense");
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
        };
      };
    };
  };

  public shared ({ caller }) func deleteExpense(id : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete expenses");
    };
    switch (expenses.get(id)) {
      case (null) { Runtime.trap("Expense not found") };
      case (?expense) {
        switch (patients.get(expense.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can delete expense");
            };
            expenses.remove(id);
          };
        };
      };
    };
  };

  public query ({ caller }) func getExpense(id : Nat) : async Expense {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view expenses");
    };
    switch (expenses.get(id)) {
      case (null) { Runtime.trap("Expense not found") };
      case (?expense) {
        switch (patients.get(expense.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only patient owner or admin can view expense");
            };
            expense;
          };
        };
      };
    };
  };

  public query ({ caller }) func getExpensesByPatient(patientId : Nat) : async [Expense] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view expenses");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view expenses");
        };
      };
    };
    expenses.values().toArray().filter(
      func(e) { e.patientId == patientId }
    );
  };

  public query ({ caller }) func getExpensesByPatientAndDateRange(patientId : Nat, startDate : Int, endDate : Int) : async [Expense] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view expenses");
    };
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view expenses");
        };
      };
    };
    expenses.values().toArray().filter(
      func(e) { e.patientId == patientId and e.date >= startDate and e.date <= endDate }
    );
  };

  // Settings
  public shared ({ caller }) func updateSettings(unitsSystem : Text, dateFormat : Text, currencySymbol : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update settings");
    };
    settings := {
      unitsSystem;
      dateFormat;
      currencySymbol;
    };
  };

  public query func getSettings() : async Settings {
    settings;
  };

  // Data backup and restoration
  public type AppData = {
    patients : [Patient];
    vitalSigns : [VitalSign];
    medications : [Medication];
    medicalHistories : [MedicalHistory];
    expenses : [Expense];
    statusPosts : [StatusPost]; // Added for status posts
    settings : Settings;
    nextPatientId : Nat;
    nextVitalSignId : Nat;
    nextMedicationId : Nat;
    nextMedicalHistoryId : Nat;
    nextExpenseId : Nat;
    nextStatusPostId : Nat; // Added for status posts
  };

  public shared ({ caller }) func exportData() : async AppData {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admin can export data");
    };
    {
      patients = patients.values().toArray();
      vitalSigns = vitalSigns.values().toArray();
      medications = medications.values().toArray();
      medicalHistories = medicalHistories.values().toArray();
      expenses = expenses.values().toArray();
      statusPosts = statusPosts.values().toArray(); // Added for status posts
      settings;
      nextPatientId;
      nextVitalSignId;
      nextMedicationId;
      nextMedicalHistoryId;
      nextExpenseId;
      nextStatusPostId; // Added for status posts
    };
  };

  public shared ({ caller }) func importData(data : AppData) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admin can import data");
    };
    // Clear existing data
    patients.clear();
    vitalSigns.clear();
    medications.clear();
    medicalHistories.clear();
    expenses.clear();
    statusPosts.clear(); // Added for status posts

    // Import patients
    for (patient in data.patients.values()) {
      patients.add(patient.id, patient);
    };

    // Import vital signs
    for (vitalSign in data.vitalSigns.values()) {
      vitalSigns.add(vitalSign.id, vitalSign);
    };

    // Import medications
    for (medication in data.medications.values()) {
      medications.add(medication.id, medication);
    };

    // Import medical histories
    for (medicalHistory in data.medicalHistories.values()) {
      medicalHistories.add(medicalHistory.id, medicalHistory);
    };

    // Import expenses
    for (expense in data.expenses.values()) {
      expenses.add(expense.id, expense);
    };

    // Import status posts (NEW)
    for (post in data.statusPosts.values()) {
      statusPosts.add(post.id, post);
    };

    // Update settings and counters
    settings := data.settings;
    nextPatientId := data.nextPatientId;
    nextVitalSignId := data.nextVitalSignId;
    nextMedicationId := data.nextMedicationId;
    nextMedicalHistoryId := data.nextMedicalHistoryId;
    nextExpenseId := data.nextExpenseId;
    nextStatusPostId := data.nextStatusPostId; // Added for status posts
  };

  // NEW: StatusPosts CRUD
  public shared ({ caller }) func createStatusPost(patientId : Nat, content : Text, postedByUsername : Text) : async Nat {
    // Check if patient exists and user is owner or admin
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can create status post");
        };
      };
    };
    let id = nextStatusPostId;
    let post : StatusPost = {
      id;
      patientId;
      content;
      postedAt = Time.now();
      postedByUsername;
    };
    statusPosts.add(id, post);
    nextStatusPostId += 1;
    id;
  };

  public query ({ caller }) func getStatusPostsByPatient(patientId : Nat) : async [StatusPost] {
    // Check if patient exists and user is owner or admin
    switch (patients.get(patientId)) {
      case (null) { Runtime.trap("Patient not found") };
      case (?patient) {
        if (not isPatientOwner(patient, caller)) {
          Runtime.trap("Unauthorized: Only patient owner or admin can view status posts");
        };
      };
    };

    let patientPosts = statusPosts.values().toArray().filter(
      func(post) { post.patientId == patientId }
    );

    patientPosts.sort(
      func(a, b) {
        if (a.postedAt > b.postedAt) { #less } else { #greater };
      }
    );
  };

  public shared ({ caller }) func deleteStatusPost(id : Nat) : async () {
    switch (statusPosts.get(id)) {
      case (null) { Runtime.trap("Status post not found") };
      case (?post) {
        switch (patients.get(post.patientId)) {
          case (null) { Runtime.trap("Patient not found") };
          case (?patient) {
            if (not isPatientOwner(patient, caller)) {
              Runtime.trap("Unauthorized: Only post creator or admin can delete status post");
            };
            statusPosts.remove(id);
          };
        };
      };
    };
  };
};
