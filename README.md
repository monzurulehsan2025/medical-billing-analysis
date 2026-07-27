# AegisHealth - AI Pre-Payment Integrity & Claim Edit Engine MVP

A high-performance, enterprise healthcare payment integrity and pre-payment accuracy frontend MVP.

AegisHealth is a platform-based healthcare technology application specializing in pre-payment editing, preventing inaccurate claims payments, and eliminating financial waste in the healthcare ecosystem for payers, providers, and patients. This application demonstrates an interactive pre-payment editing workflow, rule evaluation sandbox, audit decisioning portal, executive payment integrity analytics, and custom policy manager.

---

## 🚀 How to Run the Frontend

The application is completely self-contained and runs purely in the browser using React 18, Babel Standalone, and Vanilla CSS with modern glassmorphism.

### Option 1: Direct File Opening
Double-click `index.html` or open it directly in any modern browser via `file://`.

### Option 2: Local HTTP Server
You can run a local HTTP server using Python or Node:

```bash
# Python 3
python3 -m http.server 8080

# Node.js
npx serve .
```
Then visit: `http://localhost:8080`

---

## 📡 5 RESTful API Endpoints & JSON Payloads

The frontend consumes 5 RESTful API endpoints. Below are the complete, concrete, realistic JSON requests and responses used by the application and printed in real-time in the embedded Live REST API Console.

---

### 1. Retrieve Pre-Payment Audit Queue (`GET /api/v1/claims/pre-pay-queue`)

* **Description**: Fetches claims currently held in the pre-payment queue flagged for accuracy edit or waste prevention review before payment disbursement.
* **HTTP Method**: `GET`
* **Path**: `/api/v1/claims/pre-pay-queue?status=FLAGGED_FOR_AUDIT&facilityType=OUTPATIENT`
* **Request Headers**:
  ```http
  Accept: application/json
  Authorization: Bearer aegis_sec_tok_994827a1f
  ```
* **Request Payload**: None *(GET request)*
* **Response Status**: `200 OK`
* **Response Payload**:
  ```json
  {
    "totalRecords": 3,
    "page": 1,
    "pageSize": 10,
    "claims": [
      {
        "claimId": "CLM-2026-8891",
        "patientId": "PAT-9082",
        "providerNpi": "1942857102",
        "providerName": "MetroHealth Surgical Center",
        "facilityType": "Outpatient",
        "serviceDate": "2026-07-20",
        "cptCodes": ["99214", "93000", "93010"],
        "icd10Codes": ["I10", "R07.9"],
        "totalBilled": 1850.00,
        "estimatedSavings": 450.00,
        "riskScore": 87,
        "flagReason": "CCI Unbundling & Duplicate Modifier Risk",
        "status": "FLAGGED_FOR_AUDIT"
      },
      {
        "claimId": "CLM-2026-8892",
        "patientId": "PAT-4112",
        "providerNpi": "1487293019",
        "providerName": "Apex Orthopedic Specialists",
        "facilityType": "Outpatient",
        "serviceDate": "2026-07-22",
        "cptCodes": ["29881", "29877"],
        "icd10Codes": ["M23.22"],
        "totalBilled": 4200.00,
        "estimatedSavings": 1200.00,
        "riskScore": 92,
        "flagReason": "Mutually Exclusive Procedure Pair",
        "status": "FLAGGED_FOR_AUDIT"
      },
      {
        "claimId": "CLM-2026-8893",
        "patientId": "PAT-7731",
        "providerNpi": "1029384756",
        "providerName": "St. Jude Diagnostic Imaging",
        "facilityType": "Outpatient",
        "serviceDate": "2026-07-24",
        "cptCodes": ["71046", "71045"],
        "icd10Codes": ["J18.9"],
        "totalBilled": 950.00,
        "estimatedSavings": 320.00,
        "riskScore": 65,
        "flagReason": "Duplicate Image Billing in 24h Window",
        "status": "FLAGGED_FOR_AUDIT"
      }
    ]
  }
  ```

---

### 2. Evaluate Claim with Aegis AI Rule Engine (`POST /api/v1/claims/rules/evaluate`)

* **Description**: Evaluates line items and procedure codes of a claim against Aegis pre-payment editing rules (CMS NCCI edits, unbundling checks, upcoding analysis).
* **HTTP Method**: `POST`
* **Path**: `/api/v1/claims/rules/evaluate`
* **Request Headers**:
  ```http
  Content-Type: application/json
  Authorization: Bearer aegis_sec_tok_994827a1f
  ```
* **Request Payload**:
  ```json
  {
    "claimId": "CLM-2026-8891",
    "providerNpi": "1942857102",
    "lineItems": [
      {
        "cptCode": "99214",
        "description": "Office Visit Est Level 4",
        "units": 1,
        "billedAmount": 350.00
      },
      {
        "cptCode": "93000",
        "description": "Electrocardiogram Complete",
        "units": 1,
        "billedAmount": 1100.00
      },
      {
        "cptCode": "93010",
        "description": "ECG Report & Interpretation",
        "units": 1,
        "billedAmount": 400.00
      }
    ],
    "diagnosisCodes": ["I10", "R07.9"]
  }
  ```
* **Response Status**: `200 OK`
* **Response Payload**:
  ```json
  {
    "evaluationId": "EVAL-2026-99042",
    "claimId": "CLM-2026-8891",
    "evaluatedAt": "2026-07-27T14:56:00Z",
    "overallVerdict": "ADJUSTMENT_RECOMMENDED",
    "totalBilledAmount": 1850.00,
    "recommendedPayableAmount": 1400.00,
    "potentialSavings": 450.00,
    "confidenceScore": 0.96,
    "ruleTriggers": [
      {
        "ruleId": "RULE-CCI-93010",
        "ruleName": "CMS National Correct Coding Initiative (NCCI) Component Unbundling",
        "severity": "HIGH",
        "flaggedCpt": "93010",
        "conflictWithCpt": "93000",
        "rationale": "CPT 93010 (ECG Interpretation) is an integral component of CPT 93000 (ECG Complete). Separate reimbursement is disallowed under NCCI edit guidelines.",
        "recommendedAction": "DENY_LINE_ITEM",
        "lineSavings": 450.00
      }
    ]
  }
  ```

---

### 3. Submit Pre-Payment Edit Decision (`PUT /api/v1/claims/:claimId/edit-decision`)

* **Description**: Allows a payment integrity specialist or medical reviewer to submit the final pre-payment edit decision (Approve AI edit, modify amount, or override rule).
* **HTTP Method**: `PUT`
* **Path**: `/api/v1/claims/CLM-2026-8891/edit-decision`
* **Request Headers**:
  ```http
  Content-Type: application/json
  Authorization: Bearer aegis_sec_tok_994827a1f
  ```
* **Request Payload**:
  ```json
  {
    "decision": "APPROVE_AI_RECOMMENDATION",
    "auditorId": "USR-AUDIT-402",
    "auditorName": "Dr. Sarah Jenkins, MD",
    "adjustedPayableAmount": 1400.00,
    "deniedLineItems": ["93010"],
    "overrideReasonCode": null,
    "clinicalNotes": "Approved AI edit. CPT 93010 represents unbundled component of 93000 billed on same DOS without separate modifier 25 justification."
  }
  ```
* **Response Status**: `200 OK`
* **Response Payload**:
  ```json
  {
    "claimId": "CLM-2026-8891",
    "status": "FINALIZED",
    "decision": "APPROVE_AI_RECOMMENDATION",
    "originalBilled": 1850.00,
    "finalPayable": 1400.00,
    "netSavings": 450.00,
    "auditTrailId": "TR-2026-778102",
    "processedAt": "2026-07-27T14:57:10Z"
  }
  ```

---

### 4. Fetch Payment Integrity Analytics (`GET /api/v1/analytics/payment-integrity`)

* **Description**: Fetches executive platform metrics summarizing total waste prevented, pre-payment editing accuracy, and top triggered rules.
* **HTTP Method**: `GET`
* **Path**: `/api/v1/analytics/payment-integrity?period=Q3-2026`
* **Request Headers**:
  ```http
  Accept: application/json
  Authorization: Bearer aegis_sec_tok_994827a1f
  ```
* **Request Payload**: None *(GET request)*
* **Response Status**: `200 OK`
* **Response Payload**:
  ```json
  {
    "period": "Q3 2026 (YTD)",
    "totalClaimsScreened": 148500,
    "totalBilledVolume": 342500000.00,
    "totalWastePrevented": 14820000.00,
    "prePayEditingAccuracy": "98.7%",
    "autoAdjudicationRate": "84.2%",
    "topTriggeredRules": [
      {
        "ruleCode": "RULE-CCI-001",
        "ruleName": "NCCI Procedure Unbundling",
        "triggerCount": 4210,
        "savingsPrevented": 5420000.00
      },
      {
        "ruleCode": "RULE-EM-004",
        "ruleName": "Evaluation & Management Upcoding",
        "triggerCount": 2890,
        "savingsPrevented": 4180000.00
      },
      {
        "ruleCode": "RULE-DUP-002",
        "ruleName": "24-Hour Duplicate Diagnostic Service",
        "triggerCount": 1740,
        "savingsPrevented": 2350000.00
      }
    ]
  }
  ```

---

### 5. Create Custom Pre-Pay Edit Policy (`POST /api/v1/rules/custom-edit-policy`)

* **Description**: Configures and deploys a new pre-payment accuracy policy rule to the Aegis editing engine.
* **HTTP Method**: `POST`
* **Path**: `/api/v1/rules/custom-edit-policy`
* **Request Headers**:
  ```http
  Content-Type: application/json
  Authorization: Bearer aegis_sec_tok_994827a1f
  ```
* **Request Payload**:
  ```json
  {
    "ruleName": "Outpatient High-Cost Imaging Repeat Check",
    "category": "RADIOLOGY_INTEGRITY",
    "cptCodes": ["71045", "71046", "74177"],
    "timeframeHours": 24,
    "actionOnMatch": "FLAG_FOR_MEDICAL_REVIEW",
    "autoAdjust": false,
    "effectiveDate": "2026-08-01",
    "createdBy": "System_Architect_PrePay"
  }
  ```
* **Response Status**: `201 Created`
* **Response Payload**:
  ```json
  {
    "ruleId": "RULE-2026-POL-992",
    "ruleName": "Outpatient High-Cost Imaging Repeat Check",
    "status": "ACTIVE",
    "version": "1.0.0",
    "deployedToCluster": "us-east-1-aegis-prod",
    "createdAt": "2026-07-27T14:57:45Z"
  }
  ```

---

## 🛠 Tech Stack

* **Frontend**: HTML5, JavaScript (ES6+), React 18 (via Babel Standalone)
* **Styling**: Vanilla CSS3 (Custom HSL color palette, dark mode glassmorphism, flexbox/grid layout, responsive design)
* **Icons**: Lucide Icons
* **Data Layer**: Hardcoded mock RESTful API service layer with real-time JSON inspector drawer.
