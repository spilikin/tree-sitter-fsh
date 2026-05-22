// Sample FSH exercising every entity and rule kind.
Alias: $sct = http://snomed.info/sct

Profile: ZedPatient
Parent: Patient
Id: zed-patient
Title: "Zed Patient"
Description: "A test profile."
* identifier 1..* MS
* gender from AdministrativeGender (required)
* birthDate obeys zed-1
* extension contains MetaSourceExtension named metaSource 0..1 MS
* component ^short = "comp"
* value[x] only Quantity or Reference(Observation)
* insert MetaSourceProfile

Extension: MetaSourceExtension
Id: meta-source
Context: Patient, Observation.value[x]
* value[x] only string

Logical: MyModel
Characteristics: #can-be-target
* widget 1..1 SU string "A widget"

Invariant: zed-1
Description: "Must be in the past."
Severity: #error
Expression: "birthDate < today()"

ValueSet: ZedRoles
* $sct#mother "Mother"
* include codes from system http://loinc.org
* exclude codes from valueset OtherVS and system http://x.org

CodeSystem: ZedCodes
* #alpha "Alpha"

Mapping: ZedMap
Source: ZedPatient
Target: "http://example.org"
* identifier -> "Patient.identifier"

RuleSet: MetaSourceProfile
* ^status = #active

Instance: ZedExample
InstanceOf: ZedPatient
Usage: #example
* name.given = "Ada"
