const { useState, useEffect } = React;

// Hardcoded Data & Initial State for 5 RESTful API Endpoints
const INITIAL_CLAIMS = [
  {
    claimId: "CLM-2026-8891",
    patientId: "PAT-9082",
    providerNpi: "1942857102",
    providerName: "MetroHealth Surgical Center",
    facilityType: "Outpatient",
    serviceDate: "2026-07-20",
    cptCodes: ["99214", "93000", "93010"],
    icd10Codes: ["I10", "R07.9"],
    totalBilled: 1850.00,
    estimatedSavings: 450.00,
    riskScore: 87,
    flagReason: "CCI Unbundling & Duplicate Modifier Risk",
    status: "FLAGGED_FOR_AUDIT"
  },
  {
    claimId: "CLM-2026-8892",
    patientId: "PAT-4112",
    providerNpi: "1487293019",
    providerName: "Apex Orthopedic Specialists",
    facilityType: "Outpatient",
    serviceDate: "2026-07-22",
    cptCodes: ["29881", "29877"],
    icd10Codes: ["M23.22"],
    totalBilled: 4200.00,
    estimatedSavings: 1200.00,
    riskScore: 92,
    flagReason: "Mutually Exclusive Procedure Pair",
    status: "FLAGGED_FOR_AUDIT"
  },
  {
    claimId: "CLM-2026-8893",
    patientId: "PAT-7731",
    providerNpi: "1029384756",
    providerName: "St. Jude Diagnostic Imaging",
    facilityType: "Outpatient",
    serviceDate: "2026-07-24",
    cptCodes: ["71046", "71045"],
    icd10Codes: ["J18.9"],
    totalBilled: 950.00,
    estimatedSavings: 320.00,
    riskScore: 65,
    flagReason: "Duplicate Image Billing in 24h Window",
    status: "FLAGGED_FOR_AUDIT"
  }
];

const INITIAL_ANALYTICS = {
  period: "Q3 2026 (YTD)",
  totalClaimsScreened: 148500,
  totalBilledVolume: 342500000.00,
  totalWastePrevented: 14820000.00,
  prePayEditingAccuracy: "98.7%",
  autoAdjudicationRate: "84.2%",
  topTriggeredRules: [
    {
      ruleCode: "RULE-CCI-001",
      ruleName: "NCCI Procedure Unbundling",
      triggerCount: 4210,
      savingsPrevented: 5420000.00
    },
    {
      ruleCode: "RULE-EM-004",
      ruleName: "Evaluation & Management Upcoding",
      triggerCount: 2890,
      savingsPrevented: 4180000.00
    },
    {
      ruleCode: "RULE-DUP-002",
      ruleName: "24-Hour Duplicate Diagnostic Service",
      triggerCount: 1740,
      savingsPrevented: 2350000.00
    }
  ]
};

function AegisHealthApp() {
  const [activeTab, setActiveTab] = useState('queue');
  const [claims, setClaims] = useState(INITIAL_CLAIMS);
  const [analytics, setAnalytics] = useState(INITIAL_ANALYTICS);
  const [apiLogs, setApiLogs] = useState([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(true);
  
  // Modal & Form States
  const [selectedClaimModal, setSelectedClaimModal] = useState(null);
  const [auditDecisionNotes, setAuditDecisionNotes] = useState('');
  const [selectedDecisionType, setSelectedDecisionType] = useState('APPROVE_AI_RECOMMENDATION');

  // Sandbox Evaluator State
  const [evaluatorForm, setEvaluatorForm] = useState({
    claimId: 'CLM-2026-8891',
    providerNpi: '1942857102',
    cpt1: '99214',
    cpt2: '93000',
    cpt3: '93010',
    totalBilled: 1850.00,
    icd10: 'I10, R07.9'
  });
  const [evalResult, setEvalResult] = useState(null);

  // Custom Policy Form State
  const [policyForm, setPolicyForm] = useState({
    ruleName: 'Outpatient High-Cost Imaging Repeat Check',
    category: 'RADIOLOGY_INTEGRITY',
    cptCodes: '71045, 71046, 74177',
    timeframeHours: 24,
    actionOnMatch: 'FLAG_FOR_MEDICAL_REVIEW'
  });
  const [policyCreatedMsg, setPolicyCreatedMsg] = useState(null);

  // Helper to append network log
  const logApiCall = (method, path, headers, requestPayload, status, responsePayload) => {
    const newLog = {
      id: 'LOG-' + Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      method,
      path,
      headers: headers || { 'Content-Type': 'application/json', 'Authorization': 'Bearer aegis_sec_tok_994827a1f' },
      requestPayload: requestPayload ? JSON.stringify(requestPayload, null, 2) : 'None (GET Request)',
      status,
      responsePayload: JSON.stringify(responsePayload, null, 2),
      activeTab: 'response'
    };
    setApiLogs(prev => [newLog, ...prev]);
  };

  // Initial Load API 1: GET /api/v1/claims/pre-pay-queue
  useEffect(() => {
    handleFetchQueue();
  }, []);

  const handleFetchQueue = () => {
    const path = '/api/v1/claims/pre-pay-queue?status=FLAGGED_FOR_AUDIT&facilityType=OUTPATIENT';
    const responseData = {
      totalRecords: claims.length,
      page: 1,
      pageSize: 10,
      claims: claims
    };
    logApiCall('GET', path, null, null, 200, responseData);
  };

  // API 2: POST /api/v1/claims/rules/evaluate
  const handleRunRuleEvaluation = (e) => {
    if (e) e.preventDefault();
    const reqPayload = {
      claimId: evaluatorForm.claimId,
      providerNpi: evaluatorForm.providerNpi,
      lineItems: [
        { cptCode: evaluatorForm.cpt1, description: "Office Visit Est Level 4", units: 1, billedAmount: 350.00 },
        { cptCode: evaluatorForm.cpt2, description: "Electrocardiogram Complete", units: 1, billedAmount: 1100.00 },
        { cptCode: evaluatorForm.cpt3, description: "ECG Report & Interpretation", units: 1, billedAmount: 400.00 }
      ],
      diagnosisCodes: evaluatorForm.icd10.split(',').map(s => s.trim())
    };

    const resPayload = {
      evaluationId: "EVAL-2026-" + Math.floor(10000 + Math.random() * 90000),
      claimId: evaluatorForm.claimId,
      evaluatedAt: new Date().toISOString(),
      overallVerdict: "ADJUSTMENT_RECOMMENDED",
      totalBilledAmount: parseFloat(evaluatorForm.totalBilled),
      recommendedPayableAmount: parseFloat(evaluatorForm.totalBilled) - 450.00,
      potentialSavings: 450.00,
      confidenceScore: 0.96,
      ruleTriggers: [
        {
          ruleId: "RULE-CCI-93010",
          ruleName: "CMS National Correct Coding Initiative (NCCI) Component Unbundling",
          severity: "HIGH",
          flaggedCpt: evaluatorForm.cpt3,
          conflictWithCpt: evaluatorForm.cpt2,
          rationale: `CPT ${evaluatorForm.cpt3} (ECG Interpretation) is an integral component of CPT ${evaluatorForm.cpt2} (ECG Complete). Separate reimbursement is disallowed under NCCI edit guidelines.`,
          recommendedAction: "DENY_LINE_ITEM",
          lineSavings: 450.00
        }
      ]
    };

    setEvalResult(resPayload);
    logApiCall('POST', '/api/v1/claims/rules/evaluate', null, reqPayload, 200, resPayload);
  };

  // API 3: PUT /api/v1/claims/:claimId/edit-decision
  const handleSubmitDecision = () => {
    if (!selectedClaimModal) return;
    const reqPayload = {
      decision: selectedDecisionType,
      auditorId: "USR-AUDIT-402",
      auditorName: "Dr. Sarah Jenkins, MD",
      adjustedPayableAmount: selectedClaimModal.totalBilled - selectedClaimModal.estimatedSavings,
      deniedLineItems: [selectedClaimModal.cptCodes[2] || "93010"],
      overrideReasonCode: selectedDecisionType === 'OVERRIDE_RULE' ? 'CLINICAL_NECESSITY_DOCUMENTED' : null,
      clinicalNotes: auditDecisionNotes || "Approved AI edit. CPT 93010 represents unbundled component of 93000 billed on same DOS."
    };

    const resPayload = {
      claimId: selectedClaimModal.claimId,
      status: "FINALIZED",
      decision: selectedDecisionType,
      originalBilled: selectedClaimModal.totalBilled,
      finalPayable: reqPayload.adjustedPayableAmount,
      netSavings: selectedClaimModal.estimatedSavings,
      auditTrailId: "TR-2026-" + Math.floor(100000 + Math.random() * 900000),
      processedAt: new Date().toISOString()
    };

    // Update state
    setClaims(prev => prev.map(c => c.claimId === selectedClaimModal.claimId ? { ...c, status: 'FINALIZED' } : c));
    logApiCall('PUT', `/api/v1/claims/${selectedClaimModal.claimId}/edit-decision`, null, reqPayload, 200, resPayload);
    setSelectedClaimModal(null);
    setAuditDecisionNotes('');
  };

  // API 4: GET /api/v1/analytics/payment-integrity
  const handleFetchAnalytics = () => {
    logApiCall('GET', '/api/v1/analytics/payment-integrity?period=Q3-2026', null, null, 200, analytics);
  };

  // API 5: POST /api/v1/rules/custom-edit-policy
  const handleCreatePolicyRule = (e) => {
    e.preventDefault();
    const reqPayload = {
      ruleName: policyForm.ruleName,
      category: policyForm.category,
      cptCodes: policyForm.cptCodes.split(',').map(s => s.trim()),
      timeframeHours: parseInt(policyForm.timeframeHours),
      actionOnMatch: policyForm.actionOnMatch,
      autoAdjust: false,
      effectiveDate: "2026-08-01",
      createdBy: "System_Architect_PrePay"
    };

    const resPayload = {
      ruleId: "RULE-2026-POL-" + Math.floor(100 + Math.random() * 900),
      ruleName: policyForm.ruleName,
      status: "ACTIVE",
      version: "1.0.0",
      deployedToCluster: "us-east-1-aegis-prod",
      createdAt: new Date().toISOString()
    };

    setPolicyCreatedMsg(resPayload);
    logApiCall('POST', '/api/v1/rules/custom-edit-policy', null, reqPayload, 201, resPayload);
  };

  return (
    <div className="app-container">
      {/* Top Navbar */}
      <header className="navbar">
        <div className="brand-container">
          <div className="brand-logo">
            <i data-lucide="shield-check" style={{ width: 24, height: 24 }}></i>
          </div>
          <div className="brand-text">
            <h1>AegisHealth Engine</h1>
            <div className="brand-subtitle">Pre-Payment Accuracy & Payment Integrity</div>
          </div>
        </div>

        <div className="header-badges">
          <div className="badge-klas">
            <i data-lucide="award" style={{ width: 14, height: 14 }}></i>
            Best in Class Accuracy
          </div>
          <div className="badge-cert">HI-TRUST & SOC2 Certified</div>
          <button 
            className={`btn-console-toggle ${isConsoleOpen ? 'active' : ''}`}
            onClick={() => setIsConsoleOpen(!isConsoleOpen)}
          >
            <i data-lucide="terminal" style={{ width: 16, height: 16 }}></i>
            {isConsoleOpen ? 'Hide API Console' : 'Show Live API Console'}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="main-wrapper">
        <main className="content-area">
          {/* Metrics Summary Row */}
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-header">Total Waste Prevented</div>
              <div className="metric-value">$14,820,000</div>
              <div className="metric-sub">
                <i data-lucide="trending-up" style={{ width: 14, height: 14 }}></i>
                +18.4% vs Q2 Pre-Pay Audits
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-header">Pre-Pay Accuracy Rate</div>
              <div className="metric-value">98.7%</div>
              <div className="metric-sub">Verified by Aegis Rules Core</div>
            </div>

            <div className="metric-card">
              <div className="metric-header">Auto-Adjudication Rate</div>
              <div className="metric-value">84.2%</div>
              <div className="metric-sub">Straight-Through Processing</div>
            </div>

            <div className="metric-card">
              <div className="metric-header">Active Queue Count</div>
              <div className="metric-value">{claims.filter(c => c.status === 'FLAGGED_FOR_AUDIT').length} Claims</div>
              <div className="metric-sub">Requiring Reviewer Action</div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="tabs-header">
            <button 
              className={`tab-btn ${activeTab === 'queue' ? 'active' : ''}`}
              onClick={() => { setActiveTab('queue'); handleFetchQueue(); }}
            >
              <i data-lucide="list-checks" style={{ width: 18, height: 18 }}></i>
              1. Pre-Pay Audit Queue
            </button>
            <button 
              className={`tab-btn ${activeTab === 'evaluator' ? 'active' : ''}`}
              onClick={() => setActiveTab('evaluator')}
            >
              <i data-lucide="cpu" style={{ width: 18, height: 18 }}></i>
              2. Aegis AI Rule Evaluator
            </button>
            <button 
              className={`tab-btn ${activeTab === 'policy' ? 'active' : ''}`}
              onClick={() => setActiveTab('policy')}
            >
              <i data-lucide="sliders" style={{ width: 18, height: 18 }}></i>
              3. Configure Edit Policy
            </button>
            <button 
              className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => { setActiveTab('analytics'); handleFetchAnalytics(); }}
            >
              <i data-lucide="bar-chart-3" style={{ width: 18, height: 18 }}></i>
              4. Payment Integrity Analytics
            </button>
          </div>

          {/* TAB 1: PRE-PAY AUDIT QUEUE */}
          {activeTab === 'queue' && (
            <div className="panel-card">
              <div className="panel-title">
                <span>Claims Flagged for Pre-Payment Accuracy Audit</span>
                <button className="btn-secondary" onClick={handleFetchQueue}>
                  <i data-lucide="refresh-cw" style={{ width: 14, height: 14 }}></i>
                  Re-fetch Queue (`GET /api/v1/claims/pre-pay-queue`)
                </button>
              </div>

              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Claim ID</th>
                      <th>Provider / Facility</th>
                      <th>CPT Procedure Codes</th>
                      <th>Total Billed</th>
                      <th>Est. Savings</th>
                      <th>Flag Rationale</th>
                      <th>Risk Score</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((item) => (
                      <tr key={item.claimId}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{item.claimId}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{item.providerName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>NPI: {item.providerNpi}</div>
                        </td>
                        <td>
                          {item.cptCodes.map(code => (
                            <span key={code} className="cpt-tag">{code}</span>
                          ))}
                        </td>
                        <td style={{ fontWeight: 600 }}>${item.totalBilled.toFixed(2)}</td>
                        <td style={{ color: 'var(--accent-teal)', fontWeight: 600 }}>${item.estimatedSavings.toFixed(2)}</td>
                        <td style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>{item.flagReason}</td>
                        <td>
                          <span className={`badge-risk ${item.riskScore > 85 ? 'high' : 'medium'}`}>
                            {item.riskScore} High
                          </span>
                        </td>
                        <td>
                          {item.status === 'FINALIZED' ? (
                            <span className="badge-risk low">Audited & Finalized</span>
                          ) : (
                            <button 
                              className="btn-action"
                              onClick={() => setSelectedClaimModal(item)}
                            >
                              Audit Decision
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: AI RULE EVALUATOR */}
          {activeTab === 'evaluator' && (
            <div className="panel-card">
              <div className="panel-title">
                <span>Aegis AI Pre-Pay Rule Evaluator Sandbox</span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                Test claim procedure codes in real-time against CMS NCCI edits, mutually exclusive pairs, and unbundling rules.
              </p>

              <form onSubmit={handleRunRuleEvaluation}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Claim Reference Number</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={evaluatorForm.claimId} 
                      onChange={e => setEvaluatorForm({...evaluatorForm, claimId: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label>Provider NPI</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={evaluatorForm.providerNpi} 
                      onChange={e => setEvaluatorForm({...evaluatorForm, providerNpi: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label>Primary CPT Code (Line 1)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={evaluatorForm.cpt1} 
                      onChange={e => setEvaluatorForm({...evaluatorForm, cpt1: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label>Secondary CPT Code (Line 2)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={evaluatorForm.cpt2} 
                      onChange={e => setEvaluatorForm({...evaluatorForm, cpt2: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label>Unbundled Component CPT (Line 3)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={evaluatorForm.cpt3} 
                      onChange={e => setEvaluatorForm({...evaluatorForm, cpt3: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label>Total Claim Billed ($)</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      value={evaluatorForm.totalBilled} 
                      onChange={e => setEvaluatorForm({...evaluatorForm, totalBilled: e.target.value})}
                    />
                  </div>
                </div>

                <button type="submit" className="btn-action" style={{ padding: '10px 24px', fontSize: '0.9rem' }}>
                  <i data-lucide="play" style={{ width: 16, height: 16 }}></i>
                  Run AI Rule Evaluation (`POST /api/v1/claims/rules/evaluate`)
                </button>
              </form>

              {evalResult && (
                <div style={{ marginTop: '2rem', background: 'rgba(9, 14, 26, 0.8)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
                  <h3 style={{ fontSize: '1rem', color: 'var(--primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i data-lucide="check-circle" style={{ width: 18, height: 18 }}></i>
                    Evaluation Verdict: {evalResult.overallVerdict}
                  </h3>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Recommended Payable: <strong style={{ color: '#fff' }}>${evalResult.recommendedPayableAmount.toFixed(2)}</strong> | Potential Waste Prevented: <strong style={{ color: 'var(--accent-teal)' }}>${evalResult.potentialSavings.toFixed(2)}</strong> (Confidence: {(evalResult.confidenceScore * 100).toFixed(0)}%)
                  </div>

                  {evalResult.ruleTriggers.map(rule => (
                    <div key={rule.ruleId} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                      <div style={{ fontWeight: 600, color: 'var(--risk-high)', marginBottom: 4 }}>
                        🚨 Triggered Edit Rule: {rule.ruleName} [{rule.ruleId}]
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>{rule.rationale}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CONFIGURE EDIT POLICY */}
          {activeTab === 'policy' && (
            <div className="panel-card">
              <div className="panel-title">
                <span>Deploy Custom Pre-Payment Edit Policy</span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                Configure and register new custom microservices edit rules to instantly apply across incoming claim streams.
              </p>

              <form onSubmit={handleCreatePolicyRule}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Policy Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={policyForm.ruleName} 
                      onChange={e => setPolicyForm({...policyForm, ruleName: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label>Category</label>
                    <select 
                      className="form-control" 
                      value={policyForm.category}
                      onChange={e => setPolicyForm({...policyForm, category: e.target.value})}
                    >
                      <option value="RADIOLOGY_INTEGRITY">RADIOLOGY_INTEGRITY</option>
                      <option value="SURGICAL_UNBUNDLING">SURGICAL_UNBUNDLING</option>
                      <option value="EM_UPCODING">EM_UPCODING</option>
                      <option value="DUPLICATE_BILLING">DUPLICATE_BILLING</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Target CPT / HCPCS Codes (Comma separated)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={policyForm.cptCodes} 
                      onChange={e => setPolicyForm({...policyForm, cptCodes: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label>Timeframe Lookback (Hours)</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      value={policyForm.timeframeHours} 
                      onChange={e => setPolicyForm({...policyForm, timeframeHours: e.target.value})}
                    />
                  </div>
                </div>

                <button type="submit" className="btn-action" style={{ padding: '10px 24px', fontSize: '0.9rem' }}>
                  <i data-lucide="plus-circle" style={{ width: 16, height: 16 }}></i>
                  Deploy Policy Rule (`POST /api/v1/rules/custom-edit-policy`)
                </button>
              </form>

              {policyCreatedMsg && (
                <div style={{ marginTop: '1.5rem', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontWeight: 600, color: 'var(--accent-teal)', marginBottom: 4 }}>
                    ✅ Policy Deployed Successfully to Production Cluster!
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>
                    Rule ID: {policyCreatedMsg.ruleId} | Version: {policyCreatedMsg.version} | Cluster: {policyCreatedMsg.deployedToCluster}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: EXECUTIVE ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="panel-card">
              <div className="panel-title">
                <span>Executive Payment Integrity Analytics</span>
                <button className="btn-secondary" onClick={handleFetchAnalytics}>
                  <i data-lucide="refresh-cw" style={{ width: 14, height: 14 }}></i>
                  Fetch Analytics (`GET /api/v1/analytics/payment-integrity`)
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1rem' }}>
                <div style={{ background: 'rgba(9, 14, 26, 0.6)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>Top Triggered Edit Rules (YTD)</h4>
                  {analytics.topTriggeredRules.map(r => (
                    <div key={r.ruleCode} style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <div style={{ fontWeight: 600 }}>{r.ruleName} ({r.ruleCode})</div>
                      <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                        Triggers: <strong>{r.triggerCount.toLocaleString()}</strong> | Prevented Waste: <strong style={{ color: 'var(--accent-teal)' }}>${r.savingsPrevented.toLocaleString()}</strong>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ background: 'rgba(9, 14, 26, 0.6)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>Platform Reliability & Certifications</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ padding: '10px', background: 'rgba(0, 180, 216, 0.1)', borderRadius: 'var(--radius-sm)' }}>
                      <strong>Best in Class:</strong> Pre-Payment Accuracy & Integrity Standard
                    </div>
                    <div style={{ padding: '10px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius-sm)' }}>
                      <strong>Compliance Standards:</strong> HI-TRUST & SOC2 Certified Cloud Infrastructure
                    </div>
                    <div style={{ padding: '10px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: 'var(--radius-sm)' }}>
                      <strong>Microservices Core:</strong> High-throughput microservices engine processing $340M+ quarterly claims.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* LIVE REST API INSPECTOR DRAWER */}
        <aside className={`api-console-drawer ${isConsoleOpen ? '' : 'collapsed'}`}>
          <div className="console-header">
            <div className="console-title">
              <i data-lucide="activity" style={{ width: 18, height: 18 }}></i>
              Live REST API Console ({apiLogs.length})
            </div>
            <button className="btn-secondary" style={{ padding: '4px 8px', fontSize: '0.75rem' }} onClick={() => setApiLogs([])}>
              Clear Logs
            </button>
          </div>

          <div className="console-logs-list">
            {apiLogs.length === 0 ? (
              <div style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '2rem 1rem', fontSize: '0.85rem' }}>
                No API calls logged yet. Perform actions in the application to observe RESTful payloads in real-time.
              </div>
            ) : (
              apiLogs.map(log => (
                <div className="log-card" key={log.id}>
                  <div className="log-card-header">
                    <span className={`method-tag ${log.method}`}>{log.method}</span>
                    <span className="log-path">{log.path}</span>
                    <span className="status-tag">{log.status}</span>
                  </div>

                  <div className="log-tabs">
                    <button 
                      className={`log-tab-btn ${log.activeTab === 'request' ? 'active' : ''}`}
                      onClick={() => setApiLogs(prev => prev.map(l => l.id === log.id ? { ...l, activeTab: 'request' } : l))}
                    >
                      Request JSON
                    </button>
                    <button 
                      className={`log-tab-btn ${log.activeTab === 'response' ? 'active' : ''}`}
                      onClick={() => setApiLogs(prev => prev.map(l => l.id === log.id ? { ...l, activeTab: 'response' } : l))}
                    >
                      Response JSON
                    </button>
                  </div>

                  <pre className="json-viewer">
                    {log.activeTab === 'request' ? log.requestPayload : log.responsePayload}
                  </pre>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      {/* AUDIT DECISION MODAL FOR CLAIM (API 3) */}
      {selectedClaimModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--font-display)' }}>
                Pre-Payment Edit Audit Decision: {selectedClaimModal.claimId}
              </h3>
              <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={() => setSelectedClaimModal(null)}>✕</button>
            </div>

            <div className="modal-body">
              <div style={{ background: 'rgba(9, 14, 26, 0.6)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Facility / Provider:</div>
                <div style={{ fontWeight: 600 }}>{selectedClaimModal.providerName} (NPI: {selectedClaimModal.providerNpi})</div>
                <div style={{ fontSize: '0.85rem', marginTop: 8 }}>
                  Billed Amount: <strong>${selectedClaimModal.totalBilled.toFixed(2)}</strong> | Flagged Savings: <strong style={{ color: 'var(--accent-teal)' }}>${selectedClaimModal.estimatedSavings.toFixed(2)}</strong>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label>Audit Action</label>
                <select 
                  className="form-control"
                  value={selectedDecisionType}
                  onChange={e => setSelectedDecisionType(e.target.value)}
                >
                  <option value="APPROVE_AI_RECOMMENDATION">APPROVE_AI_RECOMMENDATION (Adjust Claim)</option>
                  <option value="OVERRIDE_RULE">OVERRIDE_RULE (Approve Full Payment)</option>
                  <option value="REQUEST_CLINICAL_RECORDS">REQUEST_CLINICAL_RECORDS (Hold Claim)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Reviewer Clinical Rationale Notes</label>
                <textarea 
                  className="form-control" 
                  rows="3"
                  value={auditDecisionNotes}
                  placeholder="Enter medical necessity or coding rationale..."
                  onChange={e => setAuditDecisionNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedClaimModal(null)}>Cancel</button>
              <button className="btn-action" onClick={handleSubmitDecision}>
                Submit Audit Decision (`PUT /api/v1/claims/:claimId/edit-decision`)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Render React App & Initialize Lucide Icons
ReactDOM.render(<AegisHealthApp />, document.getElementById('root'));

setTimeout(() => {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}, 300);
