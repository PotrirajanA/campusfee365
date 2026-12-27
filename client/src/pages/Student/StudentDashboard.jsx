import { useEffect, useState } from 'react';
import Toast from '../../components/common/Toast';
import ConfirmModal from '../../components/common/ConfirmModal';
import { API_BASE_URL, getAuthHeaders } from '../../services/api';
import '../Admin/AdminDashboard.css';
import '../../components/common/ConfirmModal.css';

const PRIORITY_ORDER = ['examFee', 'tuitionFee', 'hostelFee', 'busFee'];

function formatAmount(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function StudentDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('personal');
  const [fees, setFees] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loadingFees, setLoadingFees] = useState(true);

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payMode, setPayMode] = useState('category'); // 'category' | 'amount'
  const [selectedItems, setSelectedItems] = useState([]);
  const [customAmount, setCustomAmount] = useState('');
  const [confirmPayOpen, setConfirmPayOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => setToast({ message, type });

  useEffect(() => {
    if (!user?._id) {
      setLoadingFees(false);
      return;
    }

    Promise.all([
      fetch(`${API_BASE_URL}/fees/student/${user._id}`, {
        headers: getAuthHeaders(),
      }).then((res) => (res.ok ? res.json() : Promise.reject())),
      fetch(`${API_BASE_URL}/fees/student/${user._id}/payments`, {
        headers: getAuthHeaders(),
      }).then((res) => (res.ok ? res.json() : [])),
    ])
      .then(([feeData, paymentData]) => {
        setFees(feeData);
        setPayments(Array.isArray(paymentData) ? paymentData : []);
      })
      .catch(() => setFees(null))
      .finally(() => setLoadingFees(false));
  }, [user?._id]);

  const details = [
    { label: 'Roll Number', value: user?.userId },
    { label: 'Full Name', value: user?.name },
    { label: 'Email', value: user?.email },
    { label: 'Phone Number', value: user?.phone },
    {
      label: 'Department',
      value: user?.departmentName
        ? `${user.department} — ${user.departmentName}`
        : user?.department,
    },
    { label: 'Joining Year', value: user?.joiningYear },
    { label: 'Studying Year', value: user?.year },
    {
      label: 'Residence Type',
      value:
        user?.residenceType === 'Day Scholar' && user?.busType
          ? `Day Scholar (${user.busType})`
          : user?.residenceType,
    },
  ];

  const isHosteler = user?.residenceType === 'Hosteler';
  const usesCollegeBus =
    user?.residenceType === 'Day Scholar' && user?.busType === 'College Bus';

  const extraFeeRows = Array.isArray(fees?.extraFees) ? fees.extraFees : [];

  const feeRows = [
    { key: 'tuitionFee', label: 'Tuition Fee', amount: Number(fees?.tuitionFee || 0), show: true },
    { key: 'examFee', label: 'Exam Fee', amount: Number(fees?.examFee || 0), show: true },
    { key: 'hostelFee', label: 'Hostel Fee', amount: Number(fees?.hostelFee || 0), show: isHosteler },
    { key: 'busFee', label: 'Bus Fee', amount: Number(fees?.busFee || 0), show: usesCollegeBus },
    ...extraFeeRows.map((item) => ({
      key: item.key,
      label: item.label,
      amount: Number(item.amount || 0),
      show: true,
    })),
  ].filter((row) => row.show);

  const dynamicPriorityOrder = [
    ...PRIORITY_ORDER,
    ...extraFeeRows.map((item) => item.key),
  ];

  const totalFee = Number(fees?.totalFee || 0);
  const paidAmount = Number(fees?.paidAmount || 0);
  const pendingAmount = Math.max(totalFee - paidAmount, 0);
  const isAllPaid = pendingAmount === 0 && totalFee > 0;

  // Allocate existing paidAmount across applicable fees in priority order
  const currentAllocation = {};
  const itemPending = {};
  {
    let remaining = paidAmount;
    for (const key of dynamicPriorityOrder) {
      const row = feeRows.find((r) => r.key === key);
      if (!row || row.amount <= 0) {
        currentAllocation[key] = 0;
        itemPending[key] = 0;
        continue;
      }
      const applied = Math.min(remaining, row.amount);
      currentAllocation[key] = applied;
      itemPending[key] = Math.max(row.amount - applied, 0);
      remaining -= applied;
    }
  }

  const toggleItem = (key) => {
    const next = selectedItems.includes(key)
      ? selectedItems.filter((item) => item !== key)
      : [...selectedItems, key];
    setSelectedItems(next);
    const sumPending = next.reduce((sum, k) => sum + (itemPending[k] || 0), 0);
    setCustomAmount(sumPending > 0 ? String(sumPending) : '');
  };

  const numericPayAmount = Number(customAmount || 0);
  const isOverpaying = numericPayAmount > pendingAmount;

  // Preview how the entered payment amount will be split across pending fees
  const previewAllocation = [];
  if (numericPayAmount > 0 && !isOverpaying) {
    const order =
      payMode === 'category'
        ? [
            ...selectedItems,
            ...PRIORITY_ORDER.filter((k) => !selectedItems.includes(k)),
          ]
        : PRIORITY_ORDER;

    let toSplit = numericPayAmount;
    for (const key of order) {
      const row = feeRows.find((r) => r.key === key);
      const due = itemPending[key] || 0;
      if (!row || due <= 0 || toSplit <= 0) continue;
      const applied = Math.min(toSplit, due);
      if (applied > 0) {
        previewAllocation.push({ label: row.label, amount: applied });
        toSplit -= applied;
      }
    }
  }

  const handleOpenPayModal = () => {
    setPayMode('category');
    setSelectedItems([]);
    setCustomAmount('');
    setPayModalOpen(true);
  };

  const handleRequestPay = () => {
    if (payMode === 'category' && selectedItems.length === 0) {
      showToast('Please select at least one unpaid fee category', 'error');
      return;
    }
    if (!Number.isFinite(numericPayAmount) || numericPayAmount <= 0) {
      showToast('Please enter a valid payment amount greater than ₹0', 'error');
      return;
    }
    if (isOverpaying) {
      showToast(
        `Amount exceeds pending total fee (${formatAmount(pendingAmount)})`,
        'error'
      );
      return;
    }
    setConfirmPayOpen(true);
  };

  const handleConfirmPay = async () => {
    setConfirmPayOpen(false);
    setPaying(true);
    try {
      const response = await fetch(`${API_BASE_URL}/fees/student/${user._id}/pay`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          mode: payMode,
          items: payMode === 'category' ? selectedItems : [],
          amount: numericPayAmount,
          userId: user?.userId,
          method: 'Online',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Payment failed');
      }

      setFees((prev) => ({ ...prev, ...data.fees }));
      if (data.payment) {
        setPayments((prev) => [data.payment, ...prev]);
      }
      setPayModalOpen(false);
      setSelectedItems([]);
      setCustomAmount('');
      showToast(
        `Payment successful! ${formatAmount(data.payment.amount)} paid (Ref: ${data.payment.transactionId})`
      );
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!fees || paidAmount <= 0) return;
    const printWindow = window.open('', '_blank', 'width=760,height=840');
    if (!printWindow) {
      showToast('Please allow pop-ups to download the receipt', 'error');
      return;
    }

    const rowsHtml = feeRows
      .map((row) => {
        const applied = currentAllocation[row.key] || 0;
        const rowPending = itemPending[row.key] || 0;
        const statusText = rowPending === 0 && row.amount > 0 ? 'Paid' : applied > 0 ? 'Partial' : 'Pending';
        return `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${row.label}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:center;">${statusText}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatAmount(applied)}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatAmount(row.amount)}</td>
          </tr>
        `;
      })
      .join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Fee Receipt - ${user?.userId}</title>
        </head>
        <body style="font-family:system-ui,sans-serif;padding:32px;color:#0f172a;">
          <div style="max-width:640px;margin:0 auto;border:1px solid #cbd5e1;border-radius:12px;padding:28px;">
            <h1 style="margin:0;color:#1e3a8a;">Smart Campus 365</h1>
            <p style="margin:4px 0 20px;color:#64748b;">Official Fee Receipt</p>
            <hr style="border:none;border-top:1px solid #e2e8f0;margin-bottom:20px;" />
            <p><strong>Name:</strong> ${user?.name || '-'}</p>
            <p><strong>Roll No:</strong> ${user?.userId || '-'}</p>
            <p><strong>Department:</strong> ${user?.department || '-'} | <strong>Year:</strong> ${user?.year || '-'}</p>
            <p><strong>Date:</strong> ${new Date().toLocaleDateString('en-IN')}</p>
            <p><strong>Status:</strong> ${fees.paymentStatus || 'Pending'}</p>
            <table style="width:100%;border-collapse:collapse;margin:20px 0;">
              <thead>
                <tr style="background:#f8fafc;">
                  <th style="padding:10px;text-align:left;border-bottom:2px solid #cbd5e1;">Fee Type</th>
                  <th style="padding:10px;text-align:center;border-bottom:2px solid #cbd5e1;">Status</th>
                  <th style="padding:10px;text-align:right;border-bottom:2px solid #cbd5e1;">Paid</th>
                  <th style="padding:10px;text-align:right;border-bottom:2px solid #cbd5e1;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
            <div style="text-align:right;line-height:1.8;">
              <div><strong>Total Fee:</strong> ${formatAmount(totalFee)}</div>
              <div style="color:#15803d;"><strong>Paid Amount:</strong> ${formatAmount(paidAmount)}</div>
              <div style="color:#b45309;"><strong>Pending Amount:</strong> ${formatAmount(pendingAmount)}</div>
            </div>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const confirmSummary = previewAllocation
    .map((p) => `${p.label}: ${formatAmount(p.amount)}`)
    .join(', ');

  return (
    <div className="admin-layout">
      <header className="topbar-nav">
        <div className="topbar-inner">
          <div className="topbar-brand">
            <div className="topbar-logo">SC</div>
            <span className="topbar-title">Smart Campus 365</span>
          </div>

          <div className="topbar-user">
            <div className="topbar-user-info">
              <div className="topbar-user-name">{user?.name}</div>
              <div className="topbar-user-id">{user?.userId}</div>
            </div>
            <span className="role-pill">Student</span>
            <span className="topbar-divider" />
            <button type="button" className="signout-btn" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="page-header-band">
        <div className="page-header-inner">
          <h1 className="page-heading">Student Portal</h1>
          <p className="page-subheading">
            View your personal details, fee breakdown, and payment history.
          </p>

          <nav className="underline-tabs">
            <button
              type="button"
              className={`underline-tab-btn ${activeTab === 'personal' ? 'active' : ''}`}
              onClick={() => setActiveTab('personal')}
            >
              Personal Details
            </button>
            <button
              type="button"
              className={`underline-tab-btn ${activeTab === 'fees' ? 'active' : ''}`}
              onClick={() => setActiveTab('fees')}
            >
              Fee Details
            </button>
          </nav>
        </div>
      </div>

      <main className="admin-main">
        <div className="admin-topbar">
          <h1>{activeTab === 'personal' ? 'Personal Details' : 'Fee Details'}</h1>
        </div>

        {activeTab === 'personal' && (
          <section className="admin-card">
            <h3>Student Information</h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
              }}
            >
              {details.map((item) => (
                <div
                  key={item.label}
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: '#64748b',
                      marginBottom: '0.25rem',
                    }}
                  >
                    {item.label}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 600, color: '#0f172a' }}>
                    {item.value || '-'}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'fees' && (
          <>
            <section className="admin-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                  flexWrap: 'wrap',
                  gap: '0.65rem',
                }}
              >
                <h3 style={{ margin: 0 }}>Fee Summary</h3>
                {fees && (
                  <span
                    style={{
                      padding: '0.28rem 0.8rem',
                      borderRadius: '999px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      background: isAllPaid ? '#dcfce7' : '#fef3c7',
                      color: isAllPaid ? '#15803d' : '#b45309',
                    }}
                  >
                    Status: {fees.paymentStatus || 'Pending'}
                  </span>
                )}
              </div>

              {loadingFees ? (
                <div className="empty-state">Loading fee details...</div>
              ) : !fees ? (
                <div className="empty-state">Fee details are not available yet.</div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1rem',
                  }}
                >
                  <div
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: '12px',
                      padding: '1.1rem 1.25rem',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: '#1e40af',
                        marginBottom: '0.35rem',
                      }}
                    >
                      Total Fee
                    </div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e3a8a' }}>
                      {formatAmount(totalFee)}
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: '12px',
                      padding: '1.1rem 1.25rem',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: '#15803d',
                        marginBottom: '0.35rem',
                      }}
                    >
                      Paid Amount
                    </div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#166534' }}>
                      {formatAmount(paidAmount)}
                    </div>
                  </div>

                  <div
                    style={{
                      background: pendingAmount > 0 ? '#fffbeb' : '#f0fdf4',
                      border: `1px solid ${pendingAmount > 0 ? '#fde68a' : '#bbf7d0'}`,
                      borderRadius: '12px',
                      padding: '1.1rem 1.25rem',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: pendingAmount > 0 ? '#b45309' : '#15803d',
                        marginBottom: '0.35rem',
                      }}
                    >
                      Pending Amount
                    </div>
                    <div
                      style={{
                        fontSize: '1.4rem',
                        fontWeight: 800,
                        color: pendingAmount > 0 ? '#92400e' : '#166534',
                      }}
                    >
                      {formatAmount(pendingAmount)}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {fees && (
              <section className="admin-card">
                <h3>Fee Breakdown</h3>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1rem',
                  }}
                >
                  {feeRows.map((row) => {
                    const applied = currentAllocation[row.key] || 0;
                    const rowPending = itemPending[row.key] || 0;
                    const isRowPaid = row.amount > 0 && rowPending === 0;
                    const isRowPartial = !isRowPaid && applied > 0;
                    const percent =
                      row.amount > 0 ? Math.min(Math.round((applied / row.amount) * 100), 100) : 0;

                    const theme = isRowPaid
                      ? {
                          bg: '#dcfce7',
                          border: '#86efac',
                          accent: '#16a34a',
                          badgeBg: '#16a34a',
                          badgeText: '#ffffff',
                          label: '✓ Paid',
                        }
                      : isRowPartial
                      ? {
                          bg: '#dbeafe',
                          border: '#93c5fd',
                          accent: '#2563eb',
                          badgeBg: '#2563eb',
                          badgeText: '#ffffff',
                          label: `◐ Partial (${percent}%)`,
                        }
                      : {
                          bg: '#fef3c7',
                          border: '#fcd34d',
                          accent: '#d97706',
                          badgeBg: '#d97706',
                          badgeText: '#ffffff',
                          label: '◷ Pending',
                        };

                    return (
                      <div
                        key={row.key}
                        style={{
                          background: theme.bg,
                          border: `1.5px solid ${theme.border}`,
                          borderLeft: `5px solid ${theme.accent}`,
                          borderRadius: '12px',
                          padding: '1.05rem 1.2rem',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '0.6rem',
                            gap: '0.5rem',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              color: '#0f172a',
                            }}
                          >
                            {row.label}
                          </span>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '0.2rem 0.6rem',
                              borderRadius: '999px',
                              background: theme.badgeBg,
                              color: theme.badgeText,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {theme.label}
                          </span>
                        </div>

                        <div
                          style={{
                            fontSize: '1.3rem',
                            fontWeight: 800,
                            color: '#0f172a',
                            marginBottom: '0.55rem',
                          }}
                        >
                          {formatAmount(row.amount)}
                        </div>

                        {isRowPartial && (
                          <div
                            style={{
                              width: '100%',
                              height: '6px',
                              background: 'rgba(255,255,255,0.8)',
                              borderRadius: '999px',
                              overflow: 'hidden',
                              marginBottom: '0.55rem',
                            }}
                          >
                            <div
                              style={{
                                width: `${percent}%`,
                                height: '100%',
                                background: theme.accent,
                                borderRadius: '999px',
                              }}
                            />
                          </div>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '0.8rem',
                            color: '#334155',
                            fontWeight: 600,
                          }}
                        >
                          <span>Paid: {formatAmount(applied)}</span>
                          <span>Pending: {formatAmount(rowPending)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div
                  style={{
                    marginTop: '1.5rem',
                    paddingTop: '1.25rem',
                    borderTop: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={handleDownloadReceipt}
                    disabled={paidAmount <= 0}
                    title={
                      paidAmount <= 0
                        ? 'Pay at least one fee to download receipt'
                        : 'Download fee receipt'
                    }
                    style={{
                      padding: '0.8rem 1.65rem',
                      fontSize: '0.98rem',
                      ...(paidAmount <= 0
                        ? { opacity: 0.5, cursor: 'not-allowed' }
                        : {}),
                    }}
                  >
                    Download Receipt
                  </button>
                  {!isAllPaid && (
                    <button
                      type="button"
                      className="admin-btn-primary"
                      onClick={handleOpenPayModal}
                      style={{
                        padding: '0.8rem 1.85rem',
                        fontSize: '0.98rem',
                      }}
                    >
                      Pay Online
                    </button>
                  )}
                </div>
              </section>
            )}

            {fees && (
              <section className="admin-card">
                <h3>Payment History ({payments.length})</h3>
                {payments.length === 0 ? (
                  <div className="empty-state">No payments made yet.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Time</th>
                          <th>Amount</th>
                          <th>Payment Method</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((pay) => (
                          <tr key={pay._id}>
                            <td>{pay.date}</td>
                            <td>{pay.time}</td>
                            <td style={{ fontWeight: 700, color: '#15803d' }}>
                              {formatAmount(pay.amount)}
                            </td>
                            <td>{pay.method}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {payModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box" style={{ maxWidth: '480px' }}>
            <h3>Pay Fees Online</h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.4rem',
                background: '#f1f5f9',
                padding: '0.3rem',
                borderRadius: '10px',
                margin: '0.75rem 0 1rem',
              }}
            >
              <button
                type="button"
                className={`admin-nav-btn ${payMode === 'category' ? 'active' : ''}`}
                style={{
                  textAlign: 'center',
                  padding: '0.5rem',
                  color: payMode === 'category' ? '#ffffff' : '#334155',
                }}
                onClick={() => setPayMode('category')}
              >
                By Category
              </button>
              <button
                type="button"
                className={`admin-nav-btn ${payMode === 'amount' ? 'active' : ''}`}
                style={{
                  textAlign: 'center',
                  padding: '0.5rem',
                  color: payMode === 'amount' ? '#ffffff' : '#334155',
                }}
                onClick={() => {
                  setPayMode('amount');
                  setSelectedItems([]);
                  setCustomAmount('');
                }}
              >
                By Amount
              </button>
            </div>

            {payMode === 'category' && (
              <div style={{ display: 'grid', gap: '0.55rem', marginBottom: '1rem' }}>
                {feeRows.map((row) => {
                  const due = itemPending[row.key] || 0;
                  const alreadyPaid = due <= 0;
                  const checked = !alreadyPaid && selectedItems.includes(row.key);
                  return (
                    <label
                      key={row.key}
                      className={`check-chip ${checked ? 'selected' : ''} ${
                        alreadyPaid ? 'disabled' : ''
                      }`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '0.65rem 0.85rem',
                        width: '100%',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={alreadyPaid}
                          onChange={() => toggleItem(row.key)}
                        />
                        <span>
                          {row.label} {alreadyPaid ? '(Paid)' : ''}
                        </span>
                      </span>
                      <strong>{formatAmount(due)}</strong>
                    </label>
                  );
                })}
              </div>
            )}

            <div style={{ marginBottom: '0.9rem' }}>
              <label
                htmlFor="payAmountInput"
                style={{
                  display: 'block',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: '0.35rem',
                }}
              >
                Payment Amount (Max: {formatAmount(pendingAmount)})
              </label>
              <input
                id="payAmountInput"
                type="number"
                min="1"
                max={pendingAmount}
                className="admin-input"
                placeholder="Enter amount (₹)"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
              />
              {isOverpaying && (
                <p style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '0.3rem' }}>
                  Amount cannot exceed pending fee ({formatAmount(pendingAmount)}).
                </p>
              )}
            </div>

            {previewAllocation.length > 0 && (
              <div
                style={{
                  padding: '0.7rem 0.9rem',
                  background: '#eff6ff',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                  color: '#1e3a8a',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: '0.3rem' }}>
                  Auto-Split Preview:
                </div>
                {previewAllocation.map((item) => (
                  <div
                    key={item.label}
                    style={{ display: 'flex', justifyContent: 'space-between' }}
                  >
                    <span>{item.label}</span>
                    <strong>{formatAmount(item.amount)}</strong>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn-cancel"
                onClick={() => setPayModalOpen(false)}
                disabled={paying}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn-primary"
                onClick={handleRequestPay}
                disabled={
                  paying ||
                  isOverpaying ||
                  numericPayAmount <= 0 ||
                  (payMode === 'category' && selectedItems.length === 0)
                }
              >
                {paying ? 'Processing...' : `Pay ${formatAmount(numericPayAmount)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmPayOpen}
        title="Confirm Payment"
        message={`Pay ${formatAmount(numericPayAmount)} now? (${confirmSummary})`}
        confirmLabel="Confirm & Pay"
        confirmVariant="primary"
        onConfirm={handleConfirmPay}
        onCancel={() => setConfirmPayOpen(false)}
      />

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />
    </div>
  );
}

export default StudentDashboard;
