// apps/web/src/admin/pages/EstimateDetailPage.tsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

interface Estimate {
  id: string;
  estimateNumber: string;
  type: string;
  title: string;
  description: string;
  amount: number;
  status: string;
  followUpCount: number;
  lastFollowUp: string | null;
  nextFollowUp: string | null;
  lostReason: string | null;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
    primaryPhone: string;
    serviceAddress: string;
  };
  convertedToJob: {
    id: string;
    jobNumber: string;
    status: string;
  } | null;
  followUps: FollowUp[];
}

interface FollowUp {
  id: string;
  method: string;
  notes: string;
  outcome: string;
  completedAt: string;
  createdAt: string;
}

export default function EstimateDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);

  useEffect(() => {
    loadEstimate();
  }, [id]);

  const loadEstimate = async () => {
    try {
      const response = await axios.get(`/api/crm/estimates/${id}`);
      setEstimate(response.data);
    } catch (error) {
      console.error('Failed to load estimate:', error);
      alert('Failed to load estimate');
      navigate('/admin/crm/estimates');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string, lostReason?: string) => {
    try {
      await axios.put(`/api/crm/estimates/${id}/status`, {
        status: newStatus,
        lostReason
      });
      alert(`Estimate marked as ${newStatus}!`);
      loadEstimate();
      setShowStatusModal(false);
    } catch (error) {
      alert('Failed to update status');
    }
  };

  const handleConvertToJob = async () => {
    if (!confirm('Convert this estimate to a job? This cannot be undone.')) return;

    try {
      const response = await axios.post(`/api/crm/estimates/${id}/convert`);
      alert(`✓ Converted to Job ${response.data.job.jobNumber}!`);
      navigate(`/admin/crm/jobs/${response.data.job.id}`);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to convert estimate');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ width: '48px', height: '48px', border: '4px solid #E5E7EB', borderTopColor: '#3B82F6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!estimate) return null;

  const canConvert = ['sent', 'approved'].includes(estimate.status) && !estimate.convertedToJob;
  const canEdit = !['converted', 'lost'].includes(estimate.status);

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      {/* Header Bar */}
      <div style={{ background: 'white', borderBottom: '1px solid #E5E7EB', padding: '20px 40px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => navigate('/admin/crm/estimates')}
              style={{
                background: 'white',
                border: '1px solid #E5E7EB',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                color: '#6B7280'
              }}
            >
              ← Back
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>
                {estimate.estimateNumber}
              </h1>
              <p style={{ margin: '4px 0 0 0', color: '#6B7280', fontSize: '14px' }}>
                {estimate.title}
              </p>
            </div>
          </div>
          <StatusBadge status={estimate.status} large />
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
          {/* Main Content */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Quick Actions Card */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h2 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 'bold' }}>
                📋 Quick Actions
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                {/* Mark as Sent */}
                {estimate.status === 'draft' && (
                  <ActionButton
                    label="Mark as Sent"
                    icon="📧"
                    color="#3B82F6"
                    onClick={() => handleStatusChange('sent')}
                    description="Customer has received the estimate"
                  />
                )}

                {/* Mark as Approved */}
                {estimate.status === 'sent' && (
                  <ActionButton
                    label="Mark as Approved"
                    icon="✅"
                    color="#10B981"
                    onClick={() => handleStatusChange('approved')}
                    description="Customer approved the estimate"
                  />
                )}

                {/* Convert to Job */}
                {canConvert && (
                  <ActionButton
                    label="Convert to Job"
                    icon="🚀"
                    color="#8B5CF6"
                    onClick={handleConvertToJob}
                    description="Create job and start work"
                    highlight
                  />
                )}

                {/* Add Follow-up */}
                {canEdit && (
                  <ActionButton
                    label="Add Follow-up"
                    icon="📞"
                    color="#F59E0B"
                    onClick={() => setShowFollowUpModal(true)}
                    description="Log a call or email"
                  />
                )}

                {/* Change Status */}
                {canEdit && (
                  <ActionButton
                    label="Change Status"
                    icon="🔄"
                    color="#6B7280"
                    onClick={() => setShowStatusModal(true)}
                    description="Update estimate status"
                  />
                )}

                {/* Mark as Lost */}
                {canEdit && (
                  <ActionButton
                    label="Mark as Lost"
                    icon="❌"
                    color="#EF4444"
                    onClick={() => setShowStatusModal(true)}
                    description="Customer declined"
                  />
                )}
              </div>
            </div>

            {/* Estimate Details */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h2 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 'bold' }}>
                📄 Estimate Details
              </h2>
              <div style={{ display: 'grid', gap: '16px' }}>
                <DetailRow label="Type" value={estimate.type === 'repipe' ? '🔧 Repipe' : '⚙️ Service'} />
                <DetailRow label="Amount" value={`$${Number(estimate.amount).toLocaleString()}`} />
                <DetailRow label="Description" value={estimate.description || 'No description'} />
                <DetailRow label="Created" value={new Date(estimate.createdAt).toLocaleString()} />
                <DetailRow label="Last Updated" value={new Date(estimate.updatedAt).toLocaleString()} />
              </div>
            </div>

           {/* Follow-up History */}
<div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
    <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
      📞 Follow-up History ({estimate.followUps.length})
    </h2>

    {canEdit && (
      <button
        onClick={() => setShowFollowUpModal(true)}
        style={{
          background: '#3B82F6',
          color: 'white',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '8px',
          cursor: 'pointer',
          fontSize: '14px'
        }}
      >
        + Add Follow-up
      </button>
    )}
  </div>

  {estimate.followUps.length === 0 ? (
    <div style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>
      No follow-ups yet. Add one to track communication with the customer.
    </div>
  ) : (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
       {estimate.followUps.map((followUp) => (
        <div
          key={followUp.id}
          style={{
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: '16px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
              {followUp.method === 'phone' ? '📞 Phone Call' : '📧 Email'}
            </span>
            <span style={{ fontSize: '12px', color: '#6B7280' }}>
              {new Date(followUp.completedAt || followUp.createdAt).toLocaleString()}
            </span>
          </div>

          {followUp.outcome && (
            <div style={{ fontSize: '12px', color: '#10B981', marginBottom: '4px' }}>
              Outcome: {followUp.outcome}
            </div>
          )}

          {followUp.notes && (
            <div style={{ fontSize: '14px', color: '#6B7280' }}>
              {followUp.notes}
            </div>
          )}
        </div>
      ))}
    </div>
  )}
</div>
</div>

          {/* Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Customer Info */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 'bold' }}>
                👤 Customer
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                    {estimate.customer.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6B7280' }}>
                    {estimate.customer.email}
                  </div>
                </div>
                {estimate.customer.primaryPhone && (
                  <div>
                    <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>Phone</div>
                    <a
                      href={`tel:${estimate.customer.primaryPhone}`}
                      style={{ fontSize: '14px', color: '#3B82F6', textDecoration: 'none' }}
                    >
                      {estimate.customer.primaryPhone}
                    </a>
                  </div>
                )}
                {estimate.customer.serviceAddress && (
                  <div>
                    <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>Address</div>
                    <div style={{ fontSize: '14px', color: '#111827' }}>
                      {estimate.customer.serviceAddress}
                    </div>
                  </div>
                )}
                <button
                  onClick={() => navigate(`/admin/customers/${estimate.customer.id}`)}
                  style={{
                    marginTop: '8px',
                    width: '100%',
                    padding: '8px',
                    border: '1px solid #E5E7EB',
                    borderRadius: '8px',
                    background: 'white',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#3B82F6'
                  }}
                >
                  View Customer →
                </button>
              </div>
            </div>

            {/* Status Progress */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 'bold' }}>
                📊 Status Progress
              </h3>
              <StatusProgress currentStatus={estimate.status} />
            </div>

            {/* Converted Job Info */}
            {estimate.convertedToJob && (
              <div style={{ background: '#D1FAE5', border: '2px solid #10B981', borderRadius: '12px', padding: '24px' }}>
                <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold', color: '#065F46' }}>
                  ✅ Converted to Job
                </h3>
                <div style={{ fontSize: '14px', color: '#065F46', marginBottom: '8px' }}>
                  Job #: <strong>{estimate.convertedToJob.jobNumber}</strong>
                </div>
                <div style={{ fontSize: '14px', color: '#065F46', marginBottom: '12px' }}>
                  Status: {estimate.convertedToJob.status}
                </div>
                <button
                  onClick={() => navigate(`/admin/crm/jobs/${estimate.convertedToJob?.id}`)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: 'none',
                    borderRadius: '8px',
                    background: '#10B981',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}
                >
                  View Job →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showFollowUpModal && (
        <FollowUpModal
          estimateId={id!}
          onClose={() => setShowFollowUpModal(false)}
          onSuccess={() => {
            setShowFollowUpModal(false);
            loadEstimate();
          }}
        />
      )}

      {showStatusModal && (
        <StatusChangeModal
          currentStatus={estimate.status}
          onClose={() => setShowStatusModal(false)}
          onSubmit={handleStatusChange}
        />
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// Action Button Component
interface ActionButtonProps {
  label: string;
  icon: string;
  color: string;
  onClick: () => void;
  description: string;
  highlight?: boolean;
}

function ActionButton({ label, icon, color, onClick, description, highlight }: ActionButtonProps) {
  return (
    <button
      onClick={onClick}
      style={{
        background: highlight ? color : 'white',
        color: highlight ? 'white' : color,
        border: `2px solid ${color}`,
        borderRadius: '12px',
        padding: '16px',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'all 0.2s',
        boxShadow: highlight ? '0 4px 12px rgba(0,0,0,0.15)' : 'none'
      }}
      onMouseEnter={(e) => {
        if (!highlight) {
          e.currentTarget.style.background = `${color}10`;
        }
      }}
      onMouseLeave={(e) => {
        if (!highlight) {
          e.currentTarget.style.background = 'white';
        }
      }}
    >
      <div style={{ fontSize: '24px', marginBottom: '8px' }}>{icon}</div>
      <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '4px' }}>
        {label}
      </div>
      <div style={{ fontSize: '12px', opacity: 0.8 }}>
        {description}
      </div>
    </button>
  );
}

// Detail Row Component
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '12px' }}>
      <span style={{ fontSize: '14px', color: '#6B7280' }}>{label}</span>
      <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{value}</span>
    </div>
  );
}

// Status Progress Component
function StatusProgress({ currentStatus }: { currentStatus: string }) {
  const steps = [
    { key: 'draft', label: 'Draft', icon: '📝' },
    { key: 'sent', label: 'Sent', icon: '📧' },
    { key: 'approved', label: 'Approved', icon: '✅' },
    { key: 'converted', label: 'Converted', icon: '🚀' }
  ];

  const getCurrentStep = () => {
    const index = steps.findIndex(s => s.key === currentStatus);
    return index >= 0 ? index : 0;
  };

  const currentStep = getCurrentStep();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {steps.map((step, index) => (
        <div key={step.key} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: index <= currentStep ? '#10B981' : '#E5E7EB',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            flexShrink: 0
          }}>
            {index <= currentStep ? '✓' : step.icon}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{
              fontSize: '14px',
              fontWeight: '600',
              color: index <= currentStep ? '#111827' : '#9CA3AF'
            }}>
              {step.label}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Status Badge Component
function StatusBadge({ status, large }: { status: string; large?: boolean }) {
  const colors: any = {
    draft: { bg: '#F3F4F6', text: '#6B7280' },
    sent: { bg: '#DBEAFE', text: '#1E40AF' },
    approved: { bg: '#D1FAE5', text: '#065F46' },
    rejected: { bg: '#FEE2E2', text: '#991B1B' },
    converted: { bg: '#E0E7FF', text: '#3730A3' },
    lost: { bg: '#FEE2E2', text: '#991B1B' }
  };

  const color = colors[status] || colors.draft;

  return (
    <span style={{
      fontSize: large ? '14px' : '11px',
      padding: large ? '8px 16px' : '4px 8px',
      borderRadius: '8px',
      background: color.bg,
      color: color.text,
      fontWeight: '600',
      textTransform: 'capitalize'
    }}>
      {status}
    </span>
  );
}

// Follow-up Modal
interface FollowUpModalProps {
  estimateId: string;
  onClose: () => void;
  onSuccess: () => void;
}

function FollowUpModal({ estimateId, onClose, onSuccess }: FollowUpModalProps) {
  const [formData, setFormData] = useState({
    method: 'phone',
    outcome: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post('/api/crm/followups', {
        estimateId,
        ...formData,
        completedAt: new Date().toISOString()
      });
      alert('Follow-up added!');
      onSuccess();
    } catch (error) {
      alert('Failed to add follow-up');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }} onClick={onClose}>
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '32px',
          maxWidth: '500px',
          width: '90%',
          boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: '0 0 24px 0', fontSize: '24px', fontWeight: 'bold' }}>
          Add Follow-up
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Method
            </label>
            <select
              value={formData.method}
              onChange={(e) => setFormData({ ...formData, method: e.target.value })}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '14px'
              }}
            >
              <option value="phone">📞 Phone Call</option>
              <option value="email">📧 Email</option>
              <option value="text">💬 Text Message</option>
            </select>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Outcome
            </label>
            <input
              type="text"
              value={formData.outcome}
              onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
              placeholder="e.g., Left voicemail, Spoke with customer"
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '14px'
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              placeholder="Details about the conversation..."
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '14px',
                fontFamily: 'inherit',
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '10px 20px',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                background: 'white',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '8px',
                background: '#3B82F6',
                color: 'white',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? 'Adding...' : 'Add Follow-up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Status Change Modal
interface StatusChangeModalProps {
  currentStatus: string;
  onClose: () => void;
  onSubmit: (status: string, lostReason?: string) => void;
}

function StatusChangeModal({ currentStatus, onClose, onSubmit }: StatusChangeModalProps) {
  const [newStatus, setNewStatus] = useState(currentStatus);
  const [lostReason, setLostReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newStatus === 'lost' && !lostReason) {
      alert('Please provide a reason for marking as lost');
      return;
    }
    onSubmit(newStatus, lostReason);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }} onClick={onClose}>
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '32px',
          maxWidth: '500px',
          width: '90%',
          boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: '0 0 24px 0', fontSize: '24px', fontWeight: 'bold' }}>
          Change Status
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
              New Status
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '14px'
              }}
            >
              <option value="draft">📝 Draft</option>
              <option value="sent">📧 Sent</option>
              <option value="approved">✅ Approved</option>
              <option value="rejected">❌ Rejected</option>
              <option value="lost">💔 Lost</option>
            </select>
          </div>

          {newStatus === 'lost' && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600' }}>
                Reason for Loss *
              </label>
              <textarea
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                required
                rows={3}
                placeholder="Why did we lose this estimate?"
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontFamily: 'inherit',
                  resize: 'vertical'
                }}
              />
              
              </div>
        )}

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '10px 20px',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              background: 'white',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            style={{
              padding: '10px 20px',
              border: 'none',
              borderRadius: '8px',
              background: '#3B82F6',
              color: 'white',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            Update Status
          </button>
        </div>
      </form>
    </div>
  </div>
);
}
