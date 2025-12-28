// apps/web/src/admin/pages/JobDetailPage.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

interface Job {
  id: string;
  jobNumber: string;
  type: string;
  title: string;
  amount: number;
  status: string;
  startDate: string | null;
  completionDate: string | null;
  description?: string;
  notes?: string;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    address?: string;
  };
  estimate: {
    id: string;
    estimateNumber: string;
    amount: number;
    status: string;
  } | null;
}

export default function JobDetailPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (jobId) {
      loadJob(jobId);
    }
  }, [jobId]);

  const loadJob = async (id: string) => {
    try {
      const response = await axios.get(`/api/crm/jobs/${id}`);
      setJob(response.data);
    } catch (error) {
      console.error('Failed to load job:', error);
      alert('Failed to load job details');
      navigate('/admin/crm/jobs');
    } finally {
      setLoading(false);
    }
  };

  const updateJobStatus = async (newStatus: string) => {
    if (!job) return;
    
    setUpdating(true);
    try {
      await axios.put(`/api/crm/jobs/${job.id}`, { status: newStatus });
      setJob({ ...job, status: newStatus });
      alert('Job status updated successfully');
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('Failed to update job status');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F9FAFB' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '48px', height: '48px', border: '4px solid #E5E7EB', borderTopColor: '#3B82F6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: '#6B7280' }}>Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F9FAFB' }}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', marginBottom: '16px' }}>Job Not Found</h2>
          <button
            onClick={() => navigate('/admin/crm/jobs')}
            style={{ background: '#3B82F6', color: 'white', padding: '12px 24px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600' }}
          >
            ← Back to Jobs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB' }}>
      {/* Header */}
      <div style={{ background: 'white', borderBottom: '1px solid #E5E7EB', padding: '20px 40px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <button
            onClick={() => navigate('/admin/crm/jobs')}
            style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '14px', marginBottom: '12px', padding: 0 }}
          >
            ← Back to Jobs
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#111827' }}>{job.jobNumber}</h1>
              <p style={{ margin: '8px 0 0 0', color: '#6B7280', fontSize: '16px' }}>{job.title || job.customer.name}</p>
            </div>
            <StatusBadge status={job.status} large />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px' }}>
        {/* Job Info Card */}
        <div style={{ background: 'white', borderRadius: '12px', padding: '32px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ margin: '0 0 24px 0', fontSize: '20px', fontWeight: '600', color: '#111827' }}>Job Information</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '24px' }}>
            <InfoField label="Job Type" value={job.type === 'repipe' ? '🔧 Repipe' : '⚙️ Service'} />
            <InfoField label="Amount" value={`$${Number(job.amount).toLocaleString()}`} />
            <InfoField label="Status" value={
              <select
                value={job.status}
                onChange={(e) => updateJobStatus(e.target.value)}
                disabled={updating}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #E5E7EB',
                  borderRadius: '6px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  width: '100%'
                }}
              >
                <option value="pending">Pending</option>
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            } />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '24px' }}>
            <InfoField 
              label="Start Date" 
              value={job.startDate ? new Date(job.startDate).toLocaleDateString() : 'Not scheduled'} 
            />
            <InfoField 
              label="Completion Date" 
              value={job.completionDate ? new Date(job.completionDate).toLocaleDateString() : 'Not completed'} 
            />
            <InfoField 
              label="Created" 
              value={new Date(job.createdAt).toLocaleDateString()} 
            />
          </div>

          {job.description && (
            <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #E5E7EB' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>Description</label>
              <p style={{ margin: 0, color: '#6B7280', lineHeight: '1.6' }}>{job.description}</p>
            </div>
          )}

          {job.notes && (
            <div style={{ marginTop: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>Notes</label>
              <p style={{ margin: 0, color: '#6B7280', lineHeight: '1.6' }}>{job.notes}</p>
            </div>
          )}
        </div>

        {/* Customer Info Card */}
        <div style={{ background: 'white', borderRadius: '12px', padding: '32px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ margin: '0 0 24px 0', fontSize: '20px', fontWeight: '600', color: '#111827' }}>Customer Information</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
            <InfoField label="Name" value={job.customer.name} />
            <InfoField label="Email" value={job.customer.email} />
            {job.customer.phone && <InfoField label="Phone" value={job.customer.phone} />}
            {job.customer.address && <InfoField label="Address" value={job.customer.address} />}
          </div>

          <button
            onClick={() => navigate(`/admin/customers/${job.customer.id}`)}
            style={{
              marginTop: '24px',
              background: 'white',
              color: '#3B82F6',
              border: '1px solid #3B82F6',
              padding: '10px 20px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '14px'
            }}
          >
            View Customer Profile →
          </button>
        </div>

        {/* Estimate Link Card */}
        {job.estimate && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '32px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h2 style={{ margin: '0 0 24px 0', fontSize: '20px', fontWeight: '600', color: '#111827' }}>Related Estimate</h2>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', background: '#F9FAFB', borderRadius: '8px' }}>
              <div>
                <div style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                  {job.estimate.estimateNumber}
                </div>
                <div style={{ fontSize: '14px', color: '#6B7280' }}>
                  Original Amount: ${Number(job.estimate.amount).toLocaleString()}
                </div>
                <StatusBadge status={job.estimate.status} />
              </div>
              <button
                onClick={() => navigate(`/admin/crm/estimatedetails?id=${job.estimate.id}`)}
                style={{
                  background: '#3B82F6',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                View Estimate →
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#6B7280', marginBottom: '8px', textTransform: 'uppercase' }}>
        {label}
      </label>
      <div style={{ fontSize: '16px', color: '#111827', fontWeight: '500' }}>
        {value}
      </div>
    </div>
  );
}

function StatusBadge({ status, large }: { status: string; large?: boolean }) {
  const colors: any = {
    pending: { bg: '#FEF3C7', text: '#92400E' },
    scheduled: { bg: '#DBEAFE', text: '#1E40AF' },
    in_progress: { bg: '#E0E7FF', text: '#3730A3' },
    completed: { bg: '#D1FAE5', text: '#065F46' },
    cancelled: { bg: '#FEE2E2', text: '#991B1B' },
    draft: { bg: '#F3F4F6', text: '#6B7280' },
    sent: { bg: '#DBEAFE', text: '#1E40AF' },
    approved: { bg: '#D1FAE5', text: '#065F46' },
    rejected: { bg: '#FEE2E2', text: '#991B1B' }
  };

  const color = colors[status] || colors.pending;

  return (
    <span style={{
      fontSize: large ? '14px' : '11px',
      padding: large ? '8px 16px' : '4px 8px',
      borderRadius: '6px',
      background: color.bg,
      color: color.text,
      fontWeight: '600',
      textTransform: 'capitalize',
      display: 'inline-block'
    }}>
      {status.replace('_', ' ')}
    </span>
  );
}
